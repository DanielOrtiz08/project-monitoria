# Sistema de Monitorias Academicas

Sistema de gestion de monitorias universitarias con 4 roles: Administrador, Docente, Estudiante y Monitor.

## Requisitos Previos

- Node.js 18+
- PostgreSQL 14+ instalado y ejecutandose localmente

## Configuracion de Base de Datos

1. Crear una base de datos PostgreSQL llamada `monitorias`:

```bash
# Conectarse a PostgreSQL
psql -U postgres

# Crear la base de datos
CREATE DATABASE monitorias;

# Salir
\q
```

2. Configurar las credenciales en el archivo `.env` (ya configurado por defecto):

```
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/monitorias
JWT_SECRET=monitorias_secret_key_2025
PORT=3001
```

Si tu usuario o contrasena de PostgreSQL son diferentes, actualiza `DATABASE_URL` en `.env`.

## Instalacion y Ejecucion

```bash
# Instalar dependencias
npm install

# Ejecutar el servidor y cliente en modo desarrollo
npm run dev
```

El servidor backend se ejecuta en `http://localhost:3001` y el frontend en `http://localhost:5173`.

Al iniciar el servidor por primera vez, se crean automaticamente todas las tablas y se insertan datos de prueba.

## Cuentas de Prueba

| Rol | Email | Contrasena |
|-----|-------|------------|
| Administrador | admin@universidad.edu | admin123 |
| Docente | garcia@universidad.edu | docente123 |
| Docente | lopez@universidad.edu | docente123 |
| Estudiante | carlos@universidad.edu | est123 |
| Estudiante | maria@universidad.edu | est123 |
| Estudiante | juan@universidad.edu | est123 |
| Monitor | ana@universidad.edu | mon123 |
| Monitor | luis@universidad.edu | mon123 |

## Datos de Prueba Incluidos

- 4 solicitudes de plaza (1 aprobada, 1 pendiente, 1 aprobada, 1 rechazada)
- 2 plazas publicadas (1 cerrada con monitor asignado, 1 abierta)
- Postulaciones de estudiantes a las plazas
- Ana Torres asignada como monitora de Matematicas I
- Sesiones de monitoria en diferentes estados (realizada, aceptada, pendiente)
- Notificaciones de ejemplo
- Registros de auditoria

## Funcionalidades por Rol

### Administrador
- Dashboard con estadisticas generales
- Gestionar solicitudes de plaza (aprobar/rechazar)
- Ver y cerrar plazas publicadas
- Listar y filtrar usuarios por rol
- Ver todas las sesiones de monitoria
- Bitacora de auditoria con filtro por entidad
- Perfil personal editable

### Docente
- Dashboard con graficos de sesiones, solicitudes y calificaciones
- Crear solicitudes de plaza de monitoria
- Editar solicitudes pendientes
- Ver postulantes a sus plazas (con archivos adjuntos descargables)
- Seleccionar estudiante como monitor
- Rechazar postulaciones
- Ver monitores asignados
- Perfil personal editable

### Estudiante
- Ver plazas de monitoria disponibles
- Postularse a una plaza con archivos adjuntos (PDF, imagenes, documentos)
- Ver estado de sus postulaciones
- Solicitar sesiones de monitoria
- Calificar sesiones realizadas (1-5 estrellas + comentario)
- Marcar asistencia a sesiones realizadas
- Cancelar sesiones pendientes o aceptadas
- Perfil personal editable

### Monitor
- Dashboard con estadisticas de calificaciones, asistencia y sesiones
- Ver sesiones solicitadas
- Aceptar o rechazar sesiones
- Marcar sesiones como realizadas
- Cancelar sesiones aceptadas
- Ver sus asignaciones
- Historial de sesiones completadas
- Perfil personal editable

## Modulos Implementados

- **RF-01 a RF-08**: Solicitud y publicacion de plazas de monitoria
- **RF-09 a RF-15**: Postulacion de estudiantes y seleccion de monitores
- **RF-16 a RF-22**: Solicitud y gestion de sesiones de monitoria
- **RNF-01**: Autenticacion obligatoria con JWT
- **RNF-02**: Control de acceso basado en roles
- **RNF-03**: Bitacora de auditoria
- **RNF-04**: Proteccion de datos con roles restrictivos
- **RNF-11**: Validacion de campos obligatorios
- **RNF-12**: Mensajes claros de error y estado

## Comunicacion entre Roles

Las acciones realizadas por un rol se reflejan en las interfaces de los otros:
- Un docente crea una solicitud -> El admin la ve en su panel
- El admin aprueba una solicitud -> Se publica la plaza -> Los estudiantes la ven
- Un estudiante se postula -> El docente ve la postulacion
- El docente selecciona un monitor -> El estudiante recibe notificacion
- Un estudiante solicita una sesion -> El monitor la ve y puede aceptarla
- El monitor acepta/completa una sesion -> El estudiante ve el cambio de estado
- Todas las acciones se registran en la bitacora de auditoria
