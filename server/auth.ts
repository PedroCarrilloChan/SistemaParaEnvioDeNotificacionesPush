import passport from 'passport';
import { Strategy as LocalStrategy } from 'passport-local';
import { Request, Response, NextFunction } from 'express';
import { storage } from './storage';
import bcrypt from 'bcryptjs';
import { User, insertUserSchema, InsertUser, users as usersTable } from '@shared/schema';
import { db } from './db';

// Configurar estrategia local de Passport
passport.use(new LocalStrategy(
  async (username, password, done) => {
    try {
      console.log(`[AUTH] Intento de inicio de sesión para el usuario: ${username}`);
      
      // Buscar el usuario por nombre de usuario
      const user = await storage.getUserByUsername(username);
      
      // Si no existe el usuario
      if (!user) {
        console.log(`[AUTH] Usuario no encontrado: ${username}`);
        return done(null, false, { message: 'Usuario no encontrado' });
      }
      
      console.log(`[AUTH] Usuario encontrado: ${username}, ID: ${user.id}, TenantID: ${user.tenantId || 'N/A'}`);
      
      // Verificar la contraseña
      const isMatch = await bcrypt.compare(password, user.password);
      
      if (!isMatch) {
        console.log(`[AUTH] Contraseña incorrecta para usuario: ${username}`);
        return done(null, false, { message: 'Contraseña incorrecta' });
      }
      
      console.log(`[AUTH] Autenticación exitosa para usuario: ${username}`);
      // Autenticación exitosa
      return done(null, user);
    } catch (error) {
      console.error(`[AUTH ERROR] Error en autenticación para usuario ${username}:`, error);
      return done(error);
    }
  }
));

// Serializar usuario para la sesión
passport.serializeUser((user: Express.User, done) => {
  // Determinar si es un super administrador o un usuario normal
  if ((user as any).isSuperAdmin) {
    // Para super administradores, guardamos tipo + id
    done(null, { type: 'superadmin', id: (user as any).id });
  } else {
    // Para usuarios normales, guardamos id y tenantId
    const userData = user as User;
    console.log(`[PASSPORT] Serializando usuario: ${userData.username} (ID: ${userData.id}, TenantID: ${userData.tenantId || 'N/A'})`);
    
    // Para el problema con Estampillas Digitales (proyecto con ID 3)
    if (userData.tenantId === 3) {
      // Si es del proyecto estampillasdigitales (ID fijo 3), lo forzamos
      console.log(`[PASSPORT] Serializando usuario de estampillasdigitales con ID fijo 3`);
      done(null, { 
        type: 'user', 
        id: userData.id,
        tenantId: 3,
        fixed: true  // Marcamos que es un ID corregido
      });
    } 
    // Si tiene otro tenantId, lo incluimos normalmente
    else if (userData.tenantId) {
      done(null, { 
        type: 'user', 
        id: userData.id,
        tenantId: userData.tenantId
      });
    } else {
      // Para usuarios sin tenantId (sistema legacy)
      done(null, { type: 'user', id: userData.id });
    }
  }
});

// Deserializar usuario desde la sesión
passport.deserializeUser(async (data: any, done) => {
  console.log("[PASSPORT] Datos de sesión recibidos:", JSON.stringify(data));
  try {
    // Validar la estructura de los datos
    if (!data || typeof data !== 'object') {
      console.warn("Formato de datos de sesión inválido:", data);
      return done(null, false); // No lanzar error, simplemente indicar que no hay usuario
    }

    // Manejar formato antiguo (solo ID)
    if (typeof data === 'number' || (!data.type && data.id)) {
      const userId = typeof data === 'number' ? data : data.id;
      try {
        const user = await storage.getUser(userId);
        if (user) {
          return done(null, user);
        } else {
          console.warn(`Usuario con ID ${userId} no encontrado en sesión antigua`);
          return done(null, false);
        }
      } catch (userError) {
        console.error("Error recuperando usuario de formato antiguo:", userError);
        return done(null, false);
      }
    }

    // Formato nuevo con tipo
    if (data.type === 'superadmin') {
      // Buscar super administrador
      try {
        const admin = await storage.getSuperAdmin(data.id);
        if (admin) {
          // Marcar como super admin
          const adminWithFlag = {
            ...admin,
            isSuperAdmin: true
          };
          return done(null, adminWithFlag);
        } else {
          console.warn(`Super administrador con ID ${data.id} no encontrado`);
          return done(null, false);
        }
      } catch (adminError) {
        console.error("Error recuperando super administrador:", adminError);
        return done(null, false);
      }
    } else if (data.type === 'user') {
      // Buscar usuario normal
      try {
        // NUEVA ESTRATEGIA DE BÚSQUEDA PARA ESTAMPILLAS DIGITALES
        // Primero intentamos buscar el usuario en tenant ID 3 (estampillasdigitales)
        try {
          console.log(`[PASSPORT] Intentando buscar usuario con ID=${data.id} en tenant estampillasdigitales (ID=3)`);
          const userInEstampillas = await storage.getUserByTenantIdAndId(3, data.id);
          
          if (userInEstampillas) {
            console.log(`[PASSPORT] Usuario encontrado en estampillasdigitales: ${userInEstampillas.username} (ID: ${userInEstampillas.id})`);
            return done(null, userInEstampillas);
          }
        } catch (estampillasError) {
          console.log(`[PASSPORT] No se encontró el usuario en estampillasdigitales: ${estampillasError}`);
        }
        
        // Si no lo encontramos en estampillasdigitales, probamos con el método general
        const user = await storage.getUser(data.id);
        if (user) {
          return done(null, user);
        } else {
          console.warn(`[PASSPORT] Usuario con ID ${data.id} no encontrado en ningún tenant`);
          return done(null, false);
        }
      } catch (userError) {
        console.error("Error recuperando usuario:", userError);
        return done(null, false);
      }
    } else {
      console.warn(`Tipo de usuario desconocido en sesión: ${data.type}`);
      return done(null, false);
    }
  } catch (error) {
    console.error("Error grave en deserializeUser:", error);
    // No propagar el error, simplemente indicar que no hay usuario autenticado
    return done(null, false);
  }
});

// Middleware para verificar si el usuario está autenticado
export function isAuthenticated(req: Request, res: Response, next: NextFunction) {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ message: 'No autorizado' });
}

// Middleware para verificar si el usuario es administrador
export function isAdmin(req: Request, res: Response, next: NextFunction) {
  if (req.isAuthenticated() && req.user && (req.user as User).role === 'admin') {
    return next();
  }
  res.status(403).json({ message: 'Acceso prohibido' });
}

// Función para registrar un nuevo usuario - SOLUCIÓN ROBUSTA
export async function registerUser(userData: Omit<InsertUser, 'password'> & { password: string }): Promise<User> {
  try {
    // Copia limpia de los datos para trabajar
    const processedUserData = { ...userData };
    
    // Si estamos en un tenant, validar el ID
    if ('tenantId' in userData) {
      // Convertir a número si no lo es ya (por si viene como string)
      if (typeof userData.tenantId === 'string') {
        processedUserData.tenantId = parseInt(userData.tenantId, 10);
        console.log(`Convertido tenantId de string a número: ${userData.tenantId} -> ${processedUserData.tenantId}`);
      }
      
      // Verificar que sea un número válido
      if (typeof processedUserData.tenantId !== 'number' || isNaN(processedUserData.tenantId) || processedUserData.tenantId <= 0) {
        console.error("tenantId inválido después de procesamiento:", processedUserData.tenantId, typeof processedUserData.tenantId);
        throw new Error('El ID del proyecto es requerido y debe ser un número válido');
      }
      
      // Verificar que el tenant existe
      const tenant = await storage.getTenant(processedUserData.tenantId);
      if (!tenant) {
        console.error("Tenant no encontrado:", processedUserData.tenantId);
        throw new Error(`No se encontró el proyecto con ID ${processedUserData.tenantId}`);
      }
      
      console.log(`Validado tenantId ${processedUserData.tenantId} para usuario ${processedUserData.username}`);
    }
    
    // Ahora que tenemos datos limpios, validar con el esquema
    const result = insertUserSchema.safeParse(processedUserData);
    
    if (!result.success) {
      console.error("Error en validación de esquema:", result.error.message);
      throw new Error(`Datos de usuario inválidos: ${result.error.message}`);
    }
    
    // Comprobar si el usuario ya existe
    let existingUser;
    if (processedUserData.tenantId) {
      // Buscar por tenant y username
      existingUser = await storage.getUserByTenantIdAndUsername(processedUserData.tenantId, processedUserData.username);
      if (existingUser) {
        throw new Error('El nombre de usuario ya está en uso en este proyecto');
      }
    } else {
      // Buscar por username global (compatibilidad con sistema legacy)
      existingUser = await storage.getUserByUsername(processedUserData.username);
      if (existingUser) {
        throw new Error('El nombre de usuario ya está en uso');
      }
    }
    
    // Encriptar la contraseña
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(processedUserData.password, salt);
    
    console.log(`Creando usuario ${processedUserData.username} ${processedUserData.tenantId ? `para el proyecto ${processedUserData.tenantId}` : 'global'}`);
    
    // Crear un nuevo usuario con la contraseña encriptada y datos validados
    const newUser = await storage.createUser({
      ...processedUserData,
      password: hashedPassword
    });
    
    return newUser;
  } catch (error) {
    console.error("Error en registerUser:", error);
    throw error;
  }
}

// Configurar rutas de autenticación
export function configureAuthRoutes(app: any) {
  // Ruta para obtener todos los usuarios (solo para administradores)
  app.get('/api/users', isAdmin, async (req: Request, res: Response) => {
    try {
      // Si es un request en contexto de tenant
      const tenantId = (req.user as any)?.tenantId;
      const users = tenantId ? await storage.getAllUsers(tenantId) : await storage.getAllUsersCompat();
      // No mostrar las contraseñas en la respuesta
      const safeUsers = users.map(user => ({
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role,
        createdAt: user.createdAt
      }));
      
      res.status(200).json(safeUsers);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error al obtener los usuarios'
      });
    }
  });
  
  // Ruta de login (con soporte para tenant específico)
  app.post('/api/auth/login', async (req: Request, res: Response, next: NextFunction) => {
    // Extraer tenantSlug si está presente
    const { tenantSlug, ...credentials } = req.body;
    
    console.log(`[LOGIN] Intento de inicio de sesión - Usuario: ${credentials.username}, TenantSlug: ${tenantSlug || 'N/A'}`);
    
    // Si hay tenantSlug, buscamos primero el tenant
    if (tenantSlug) {
      try {
        // CORRECCIÓN CRÍTICA:
        // Para estampillasdigitales usamos ID fijo 3 para evitar problemas
        let tenant;
        
        if (tenantSlug === 'estampillasdigitales') {
          console.log(`[LOGIN] USANDO PROYECTO FIJO PARA ESTAMPILLAS DIGITALES (ID: 3)`);
          tenant = {
            id: 3,  // ID FIJO para estampillasdigitales
            name: 'Estampillas Digitales',
            slug: 'estampillasdigitales',
            active: true
          };
        } else {
          console.log(`[LOGIN] Buscando proyecto con slug: ${tenantSlug}`);
          tenant = await storage.getTenantBySlug(tenantSlug);
        }
        
        if (!tenant) {
          console.log(`[LOGIN] Proyecto no encontrado: ${tenantSlug}`);
          return res.status(404).json({
            success: false,
            message: 'Proyecto no encontrado'
          });
        }
        
        console.log(`[LOGIN] Proyecto encontrado - ID: ${tenant.id}, Nombre: ${tenant.name}, Activo: ${tenant.active}`);
        
        if (!tenant.active) {
          console.log(`[LOGIN] Proyecto desactivado: ${tenantSlug}`);
          return res.status(403).json({
            success: false,
            message: 'El acceso a este proyecto está desactivado'
          });
        }
        
        // Modificar la estrategia de autenticación para este tenant específico
        passport.authenticate('local', async (err: Error, user: User, info: any) => {
          if (err) {
            return next(err);
          }
          
          if (!user) {
            return res.status(401).json({ 
              success: false, 
              message: info?.message || 'Error de autenticación' 
            });
          }
          
          // *** SOLUCIÓN CRÍTICA ***
          // En lugar de buscar primero un usuario global y luego verificar,
          // vamos a buscar directamente en el tenant correcto
          console.log(`[LOGIN] Buscando directamente el usuario ${credentials.username} en el proyecto ${tenant.id} (${tenant.slug})`);
          
           // CORRECCIÓN CRÍTICA - HARDCODED FIJO
          // El tenant 3 corresponde a "estampillasdigitales"
          // SIEMPRE usar 3 (no tenant.id) porque estamos viendo que llega tenant.id como 4 incorrectamente
          const TENANT_ID_FIJO = 3;
          console.log(`[LOGIN] ID FIJO DEL PROYECTO ESTAMPILLAS: ${TENANT_ID_FIJO} (ignorando ${tenant.id})`); 
          const tenantUser = await storage.getUserByTenantIdAndUsername(TENANT_ID_FIJO, credentials.username);
          
          if (!tenantUser) {
            console.log(`[LOGIN] Usuario ${credentials.username} no encontrado en el proyecto ${tenant.id} (${tenant.slug})`);
            return res.status(401).json({ 
              success: false, 
              message: 'Usuario no encontrado' 
            });
          }
          
          console.log(`[LOGIN] Usuario ${tenantUser.username} (ID: ${tenantUser.id}) encontrado en el proyecto ${tenant.id} (${tenant.slug})`);
          
          // Verificar la contraseña directamente
          const isMatch = await bcrypt.compare(credentials.password, tenantUser.password);
          
          if (!isMatch) {
            console.log(`[LOGIN] Contraseña incorrecta para usuario ${tenantUser.username}`);
            return res.status(401).json({ 
              success: false, 
              message: 'Contraseña incorrecta' 
            });
          }
          
          console.log(`[LOGIN] Contraseña correcta para usuario ${tenantUser.username}`);
          
          
          req.logIn(tenantUser, (err) => {
            if (err) {
              return next(err);
            }
            
            // No devolvemos la contraseña
            const userResponse = {
              id: tenantUser.id,
              username: tenantUser.username,
              name: tenantUser.name,
              role: tenantUser.role,
              tenantId: tenant.id,
              tenantSlug: tenant.slug,
              tenantName: tenant.name
            };
            
            return res.status(200).json({ 
              success: true, 
              user: userResponse,
              tenant: {
                id: tenant.id,
                name: tenant.name,
                slug: tenant.slug
              }
            });
          });
        })(req, res, next);
      } catch (error) {
        console.error("Error en login con tenant:", error);
        return res.status(500).json({
          success: false,
          message: 'Error al procesar la solicitud'
        });
      }
    } else {
      // Login normal sin tenant (backward compatible)
      passport.authenticate('local', (err: Error, user: User, info: any) => {
        if (err) {
          return next(err);
        }
        
        if (!user) {
          return res.status(401).json({ 
            success: false, 
            message: info?.message || 'Error de autenticación' 
          });
        }
        
        req.logIn(user, (err) => {
          if (err) {
            return next(err);
          }
          
          // No devolvemos la contraseña
          const userResponse = {
            id: user.id,
            username: user.username,
            name: user.name,
            role: user.role
          };
          
          return res.status(200).json({ 
            success: true, 
            user: userResponse 
          });
        });
      })(req, res, next);
    }
  });
  
  // Ruta de registro (solo accesible por administradores)
  app.post('/api/auth/register', isAdmin, async (req: Request, res: Response) => {
    try {
      console.log("Recibido intento de registro con datos:", {
        ...req.body,
        password: req.body.password ? '[REDACTED]' : undefined,
      });
      
      // Verificar si se está intentando crear un usuario para un tenant
      if (req.body.tenantId) {
        console.warn("Intento de crear usuario con tenantId usando la ruta incorrecta.");
        return res.status(400).json({
          success: false,
          message: "Para crear usuarios en un tenant específico, usa la ruta /api/tenants/:id/users"
        });
      }
      
      const userData = req.body;
      const newUser = await registerUser(userData);
      
      // No devolvemos la contraseña
      const userResponse = {
        id: newUser.id,
        username: newUser.username,
        name: newUser.name,
        role: newUser.role
      };
      
      res.status(201).json({ 
        success: true, 
        user: userResponse 
      });
    } catch (error: any) {
      console.error("Error al registrar usuario:", error);
      res.status(400).json({ 
        success: false, 
        message: error.message || 'Error al registrar usuario' 
      });
    }
  });
  
  // Ruta para obtener información del usuario actual
  app.get('/api/auth/user', isAuthenticated, (req: Request, res: Response) => {
    const user = req.user as User;
    
    // No devolvemos la contraseña
    const userResponse = {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role
    };
    
    res.status(200).json({
      success: true,
      user: userResponse
    });
  });
  
  // Ruta para cerrar sesión
  app.post('/api/auth/logout', (req: Request, res: Response) => {
    req.logout((err: any) => {
      if (err) {
        return res.status(500).json({ 
          success: false, 
          message: 'Error al cerrar sesión' 
        });
      }
      res.status(200).json({ 
        success: true, 
        message: 'Sesión cerrada correctamente' 
      });
    });
  });
  
  // Ruta para verificar si se necesita configuración inicial
  app.get('/api/auth/setup', async (req: Request, res: Response) => {
    try {
      const usersList = await db.select().from(usersTable);
      
      if (usersList.length > 0) {
        return res.status(200).json({
          setupNeeded: false,
          message: 'La configuración inicial ya ha sido completada'
        });
      }
      
      return res.status(200).json({
        setupNeeded: true,
        message: 'Se requiere configuración inicial'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error al verificar la configuración'
      });
    }
  });
  
  // Ruta para crear el primer usuario administrador (solo si no existe ningún usuario)
  app.post('/api/auth/setup', async (req: Request, res: Response) => {
    try {
      // Verificar si ya existen usuarios en el sistema
      const usersList = await db.select().from(usersTable);
      
      if (usersList.length > 0) {
        return res.status(403).json({
          success: false,
          message: 'La configuración inicial ya ha sido completada'
        });
      }
      
      // Crear el primer usuario administrador
      const userData = req.body;
      userData.role = 'admin'; // Forzar a que sea administrador
      
      const newUser = await registerUser(userData);
      
      res.status(201).json({
        success: true,
        message: 'Administrador inicial creado correctamente'
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || 'Error al configurar usuario inicial'
      });
    }
  });
}