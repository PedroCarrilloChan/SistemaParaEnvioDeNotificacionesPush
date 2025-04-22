import { Request, Response, NextFunction } from 'express';
import { storage } from './storage';
import bcrypt from 'bcryptjs';
import passport from 'passport';
import { Strategy as LocalStrategy } from 'passport-local';
import { insertTenantSchema, insertTenantBrandingSchema, insertUserSchema, insertSuperAdminSchema, SuperAdmin } from '@shared/schema';

// Configurar estrategia local para super administradores
passport.use('super-admin', new LocalStrategy(
  async (username, password, done) => {
    try {
      // Buscar el super admin por nombre de usuario
      const admin = await storage.getSuperAdminByUsername(username);
      
      // Si no existe el super admin
      if (!admin) {
        return done(null, false, { message: 'Usuario no encontrado' });
      }
      
      // Verificar la contraseña
      const isMatch = await bcrypt.compare(password, admin.password);
      
      if (!isMatch) {
        return done(null, false, { message: 'Contraseña incorrecta' });
      }
      
      // Marcar como super admin para identificarlo
      const adminWithFlag = {
        ...admin,
        isSuperAdmin: true
      };
      
      // Autenticación exitosa
      return done(null, adminWithFlag);
    } catch (error) {
      return done(error);
    }
  }
));

// Middleware para verificar si un usuario es super administrador
export function isSuperAdmin(req: Request, res: Response, next: NextFunction) {
  if (req.isAuthenticated() && req.user && (req.user as any).isSuperAdmin) {
    return next();
  }
  res.status(403).json({ message: 'Acceso prohibido - Se requiere acceso de super administrador' });
}

// Configurar rutas para la administración SaaS
export function configureSaaSRoutes(app: any) {
  // Rutas protegidas para super administradores
  const saasRouter = (handler: (req: Request, res: Response, next: NextFunction) => any) => {
    return [isSuperAdmin, handler];
  };
  
  // Ruta para verificar si se necesita configuración inicial de SaaS
  app.get('/api/saas/setup', async (req: Request, res: Response) => {
    try {
      const superAdmins = await storage.getAllSuperAdmins();
      
      if (superAdmins.length > 0) {
        return res.status(200).json({
          setupNeeded: false,
          message: 'La configuración inicial SaaS ya ha sido completada'
        });
      }
      
      return res.status(200).json({
        setupNeeded: true,
        message: 'Se requiere configuración inicial SaaS'
      });
    } catch (error: any) {
      console.error('Error al verificar configuración SaaS:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Error al verificar la configuración SaaS'
      });
    }
  });
  
  // Ruta para autenticación de super administrador
  app.post('/api/saas/login', (req: Request, res: Response, next: NextFunction) => {
    passport.authenticate('super-admin', (err: Error, admin: SuperAdmin & { isSuperAdmin?: boolean }, info: any) => {
      if (err) {
        return next(err);
      }
      
      if (!admin) {
        return res.status(401).json({ 
          success: false, 
          message: info?.message || 'Error de autenticación'
        });
      }
      
      req.logIn(admin, (err) => {
        if (err) {
          return next(err);
        }
        
        // No devolvemos la contraseña
        const { password, ...adminResponse } = admin;
        
        return res.status(200).json({ 
          success: true, 
          admin: adminResponse
        });
      });
    })(req, res, next);
  });
  
  // Ruta para obtener información del super administrador actual
  app.get('/api/saas/me', isSuperAdmin, (req: Request, res: Response) => {
    const admin = req.user as SuperAdmin & { isSuperAdmin?: boolean };
    
    // No devolvemos la contraseña
    const { password, ...adminResponse } = admin;
    
    res.status(200).json({
      success: true,
      admin: adminResponse
    });
  });
  
  // Ruta para configuración inicial del super-admin
  app.post('/api/saas/setup', async (req: Request, res: Response) => {
    try {
      // Verificar si ya existe un super-admin
      const superAdmins = await storage.getAllSuperAdmins();
      
      if (superAdmins.length > 0) {
        return res.status(403).json({
          success: false,
          message: 'Ya existe al menos un super-administrador'
        });
      }
      
      // Validar datos
      const result = insertSuperAdminSchema.safeParse(req.body);
      
      if (!result.success) {
        return res.status(400).json({
          success: false,
          message: 'Datos inválidos',
          errors: result.error.errors 
        });
      }
      
      // Verificar si el username ya existe
      const existingAdmin = await storage.getSuperAdminByUsername(result.data.username);
      
      if (existingAdmin) {
        return res.status(400).json({
          success: false,
          message: 'Este nombre de usuario ya está en uso'
        });
      }
      
      // Encriptar la contraseña
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(result.data.password, salt);
      
      // Crear el super-admin
      const newAdmin = await storage.createSuperAdmin({
        ...result.data,
        password: hashedPassword
      });
      
      // No devolver la contraseña
      const { password, ...adminResponse } = newAdmin;
      
      res.status(201).json({
        success: true,
        admin: adminResponse,
        message: 'Super-administrador creado correctamente'
      });
    } catch (error: any) {
      console.error('Error al crear super-admin:', error);
      res.status(500).json({ 
        success: false, 
        message: error.message || 'Error al crear el super-administrador' 
      });
    }
  });

  // Obtener todos los tenants
  app.get('/api/saas/tenants', saasRouter(async (req: Request, res: Response) => {
    try {
      const tenants = await storage.getAllTenants();
      res.status(200).json(tenants);
    } catch (error: any) {
      console.error('Error al obtener tenants:', error);
      res.status(500).json({ 
        success: false, 
        message: error.message || 'Error al obtener la lista de tenants' 
      });
    }
  }));

  // Obtener un tenant específico por ID
  app.get('/api/saas/tenants/:id', saasRouter(async (req: Request, res: Response) => {
    try {
      const tenantId = parseInt(req.params.id);
      const tenant = await storage.getTenant(tenantId);
      
      if (!tenant) {
        return res.status(404).json({ 
          success: false, 
          message: 'Tenant no encontrado' 
        });
      }
      
      res.status(200).json(tenant);
    } catch (error: any) {
      console.error('Error al obtener tenant:', error);
      res.status(500).json({ 
        success: false, 
        message: error.message || 'Error al obtener el tenant' 
      });
    }
  }));

  // Crear nuevo tenant
  app.post('/api/saas/tenants', saasRouter(async (req: Request, res: Response) => {
    try {
      // Validar datos
      const result = insertTenantSchema.safeParse(req.body);
      
      if (!result.success) {
        return res.status(400).json({ 
          success: false, 
          message: 'Datos inválidos', 
          errors: result.error.errors 
        });
      }
      
      // Verificar si ya existe un tenant con el mismo slug
      const existingTenant = await storage.getTenantBySlug(result.data.slug);
      if (existingTenant) {
        return res.status(400).json({
          success: false,
          message: 'Ya existe un tenant con este identificador (slug)'
        });
      }
      
      // Crear el tenant
      const newTenant = await storage.createTenant(result.data);
      
      res.status(201).json({
        success: true,
        tenant: newTenant,
        message: 'Tenant creado correctamente'
      });
    } catch (error: any) {
      console.error('Error al crear tenant:', error);
      res.status(500).json({ 
        success: false, 
        message: error.message || 'Error al crear el tenant' 
      });
    }
  }));

  // Actualizar tenant
  app.put('/api/saas/tenants/:id', saasRouter(async (req: Request, res: Response) => {
    try {
      const tenantId = parseInt(req.params.id);
      
      // Verificar si existe el tenant
      const existingTenant = await storage.getTenant(tenantId);
      if (!existingTenant) {
        return res.status(404).json({
          success: false,
          message: 'Tenant no encontrado'
        });
      }
      
      // Validar datos
      const result = insertTenantSchema.partial().safeParse(req.body);
      
      if (!result.success) {
        return res.status(400).json({ 
          success: false, 
          message: 'Datos inválidos', 
          errors: result.error.errors 
        });
      }
      
      // Si se está actualizando el slug, verificar que no exista otro tenant con ese slug
      if (result.data.slug && result.data.slug !== existingTenant.slug) {
        const tenantWithSlug = await storage.getTenantBySlug(result.data.slug);
        if (tenantWithSlug) {
          return res.status(400).json({
            success: false,
            message: 'Ya existe un tenant con este identificador (slug)'
          });
        }
      }
      
      // Actualizar el tenant
      const updatedTenant = await storage.updateTenant(tenantId, result.data);
      
      res.status(200).json({
        success: true,
        tenant: updatedTenant,
        message: 'Tenant actualizado correctamente'
      });
    } catch (error: any) {
      console.error('Error al actualizar tenant:', error);
      res.status(500).json({ 
        success: false, 
        message: error.message || 'Error al actualizar el tenant' 
      });
    }
  }));

  // Activar tenant
  app.post('/api/saas/tenants/:id/activate', saasRouter(async (req: Request, res: Response) => {
    try {
      const tenantId = parseInt(req.params.id);
      
      // Verificar si existe el tenant
      const existingTenant = await storage.getTenant(tenantId);
      if (!existingTenant) {
        return res.status(404).json({
          success: false,
          message: 'Tenant no encontrado'
        });
      }
      
      // Activar el tenant
      const updatedTenant = await storage.activateTenant(tenantId);
      
      res.status(200).json({
        success: true,
        tenant: updatedTenant,
        message: 'Tenant activado correctamente'
      });
    } catch (error: any) {
      console.error('Error al activar tenant:', error);
      res.status(500).json({ 
        success: false, 
        message: error.message || 'Error al activar el tenant' 
      });
    }
  }));

  // Desactivar tenant
  app.post('/api/saas/tenants/:id/deactivate', saasRouter(async (req: Request, res: Response) => {
    try {
      const tenantId = parseInt(req.params.id);
      
      // Verificar si existe el tenant
      const existingTenant = await storage.getTenant(tenantId);
      if (!existingTenant) {
        return res.status(404).json({
          success: false,
          message: 'Tenant no encontrado'
        });
      }
      
      // Desactivar el tenant
      const updatedTenant = await storage.deactivateTenant(tenantId);
      
      res.status(200).json({
        success: true,
        tenant: updatedTenant,
        message: 'Tenant desactivado correctamente'
      });
    } catch (error: any) {
      console.error('Error al desactivar tenant:', error);
      res.status(500).json({ 
        success: false, 
        message: error.message || 'Error al desactivar el tenant' 
      });
    }
  }));
  
  // Eliminar tenant
  app.delete('/api/saas/tenants/:id', saasRouter(async (req: Request, res: Response) => {
    try {
      const tenantId = parseInt(req.params.id);
      
      // Verificar si existe el tenant
      const existingTenant = await storage.getTenant(tenantId);
      if (!existingTenant) {
        return res.status(404).json({
          success: false,
          message: 'Proyecto no encontrado'
        });
      }
      
      // Eliminar el tenant y sus datos relacionados
      const success = await storage.deleteTenant(tenantId);
      
      if (success) {
        res.status(200).json({
          success: true,
          message: 'Proyecto eliminado correctamente'
        });
      } else {
        res.status(500).json({
          success: false,
          message: 'No se pudo eliminar el proyecto'
        });
      }
    } catch (error: any) {
      console.error('Error al eliminar proyecto:', error);
      res.status(500).json({ 
        success: false, 
        message: error.message || 'Error al eliminar el proyecto' 
      });
    }
  }));

  // Obtener branding de un tenant
  app.get('/api/saas/tenants/:id/branding', saasRouter(async (req: Request, res: Response) => {
    try {
      const tenantId = parseInt(req.params.id);
      
      // Verificar si existe el tenant
      const existingTenant = await storage.getTenant(tenantId);
      if (!existingTenant) {
        return res.status(404).json({
          success: false,
          message: 'Tenant no encontrado'
        });
      }
      
      // Obtener el branding
      const branding = await storage.getTenantBranding(tenantId);
      
      if (!branding) {
        // Si no existe branding, devolver valores por defecto
        return res.status(200).json({
          tenantId,
          primaryColor: "#0F172A",
          logoUrl: null,
          companyName: existingTenant.name
        });
      }
      
      res.status(200).json(branding);
    } catch (error: any) {
      console.error('Error al obtener branding:', error);
      res.status(500).json({ 
        success: false, 
        message: error.message || 'Error al obtener el branding' 
      });
    }
  }));

  // Actualizar o crear branding de un tenant
  app.put('/api/saas/tenants/:id/branding', saasRouter(async (req: Request, res: Response) => {
    try {
      const tenantId = parseInt(req.params.id);
      
      // Verificar si existe el tenant
      const existingTenant = await storage.getTenant(tenantId);
      if (!existingTenant) {
        return res.status(404).json({
          success: false,
          message: 'Tenant no encontrado'
        });
      }
      
      // Validar datos
      const result = insertTenantBrandingSchema.omit({ tenantId: true }).safeParse(req.body);
      
      if (!result.success) {
        return res.status(400).json({ 
          success: false, 
          message: 'Datos inválidos', 
          errors: result.error.errors 
        });
      }
      
      // Actualizar o crear el branding
      const updatedBranding = await storage.updateTenantBranding(tenantId, {
        ...result.data,
        tenantId
      });
      
      res.status(200).json({
        success: true,
        branding: updatedBranding,
        message: 'Branding actualizado correctamente'
      });
    } catch (error: any) {
      console.error('Error al actualizar branding:', error);
      res.status(500).json({ 
        success: false, 
        message: error.message || 'Error al actualizar el branding' 
      });
    }
  }));

  // Verificar si un tenant tiene al menos un administrador
  app.get('/api/saas/tenants/:id/has-admin', saasRouter(async (req: Request, res: Response) => {
    try {
      const tenantId = parseInt(req.params.id);
      
      // Verificar si existe el tenant
      const existingTenant = await storage.getTenant(tenantId);
      if (!existingTenant) {
        return res.status(404).json({
          success: false,
          message: 'Tenant no encontrado'
        });
      }
      
      // Obtener usuarios del tenant
      const users = await storage.getAllUsers(tenantId);
      
      // Verificar si hay al menos un admin
      const hasAdmin = users.some(user => user.role === 'admin');
      
      res.status(200).json({
        tenantId,
        hasAdmin,
        totalUsers: users.length
      });
    } catch (error: any) {
      console.error('Error al verificar administrador:', error);
      res.status(500).json({ 
        success: false, 
        message: error.message || 'Error al verificar si el tenant tiene administrador' 
      });
    }
  }));

  // Crear primer admin para un tenant
  app.post('/api/saas/tenants/:id/admin', saasRouter(async (req: Request, res: Response) => {
    try {
      const tenantId = parseInt(req.params.id);
      
      // Verificar si existe el tenant
      const existingTenant = await storage.getTenant(tenantId);
      if (!existingTenant) {
        return res.status(404).json({
          success: false,
          message: 'Tenant no encontrado'
        });
      }
      
      // Validar datos
      const result = insertUserSchema.omit({ tenantId: true, role: true }).safeParse(req.body);
      
      if (!result.success) {
        return res.status(400).json({ 
          success: false, 
          message: 'Datos inválidos', 
          errors: result.error.errors 
        });
      }
      
      // Verificar si ya existe un usuario con ese username en el tenant
      const existingUser = await storage.getUserByTenantIdAndUsername(tenantId, result.data.username);
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'Ya existe un usuario con ese nombre de usuario en este tenant'
        });
      }
      
      // Encriptar la contraseña
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(result.data.password, salt);
      
      // Crear el usuario con rol admin
      const newUser = await storage.createUser({
        ...result.data,
        password: hashedPassword,
        tenantId,
        role: 'admin'
      });
      
      // No devolver la contraseña
      const { password, ...userResponse } = newUser;
      
      res.status(201).json({
        success: true,
        user: userResponse,
        message: 'Administrador creado correctamente'
      });
    } catch (error: any) {
      console.error('Error al crear administrador:', error);
      res.status(500).json({ 
        success: false, 
        message: error.message || 'Error al crear el administrador' 
      });
    }
  }));
}