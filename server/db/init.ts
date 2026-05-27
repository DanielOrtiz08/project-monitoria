import pool from './index.js';

export async function initializeDatabase() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Users table
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL CHECK (role IN ('admin', 'docente', 'estudiante', 'monitor')),
        roles TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
        student_id TEXT,
        gpa NUMERIC(3,2) DEFAULT 0,
        phone TEXT DEFAULT '',
        bio TEXT DEFAULT '',
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Audit log table
    await client.query(`
      CREATE TABLE IF NOT EXISTS audit_log (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        action TEXT NOT NULL,
        entity_type TEXT NOT NULL,
        entity_id INTEGER,
        details TEXT DEFAULT '',
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Monitoria requests (solicitudes de plaza)
    await client.query(`
      CREATE TABLE IF NOT EXISTS monitoria_requests (
        id SERIAL PRIMARY KEY,
        docente_id INTEGER REFERENCES users(id) NOT NULL,
        subject TEXT NOT NULL,
        academic_period TEXT NOT NULL,
        slots INTEGER NOT NULL DEFAULT 1,
        justification TEXT NOT NULL DEFAULT '',
        requirements TEXT NOT NULL DEFAULT '',
        min_gpa NUMERIC(3,2) DEFAULT 3.5,
        requires_passed_subject BOOLEAN DEFAULT TRUE,
        status TEXT NOT NULL DEFAULT 'Pendiente' CHECK (status IN ('Pendiente', 'Aprobada', 'Rechazada')),
        rejection_reason TEXT DEFAULT '',
        observations TEXT DEFAULT '',
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Monitoria plazas (published from approved requests)
    await client.query(`
      CREATE TABLE IF NOT EXISTS monitoria_plazas (
        id SERIAL PRIMARY KEY,
        request_id INTEGER REFERENCES monitoria_requests(id) NOT NULL,
        subject TEXT NOT NULL,
        academic_period TEXT NOT NULL,
        docente_id INTEGER REFERENCES users(id) NOT NULL,
        requirements TEXT NOT NULL DEFAULT '',
        min_gpa NUMERIC(3,2) DEFAULT 3.5,
        requires_passed_subject BOOLEAN DEFAULT TRUE,
        slots INTEGER NOT NULL DEFAULT 1,
        status TEXT NOT NULL DEFAULT 'Abierta' CHECK (status IN ('Abierta', 'Cerrada', 'Cancelada')),
        open_date DATE DEFAULT CURRENT_DATE,
        close_date DATE,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Applications (postulaciones)
    await client.query(`
      CREATE TABLE IF NOT EXISTS applications (
        id SERIAL PRIMARY KEY,
        plaza_id INTEGER REFERENCES monitoria_plazas(id) NOT NULL,
        student_id INTEGER REFERENCES users(id) NOT NULL,
        documents TEXT DEFAULT '',
        status TEXT NOT NULL DEFAULT 'En Evaluacion' CHECK (status IN ('En Evaluacion', 'Aceptada', 'Rechazada')),
        is_valid BOOLEAN DEFAULT TRUE,
        validation_notes TEXT DEFAULT '',
        observations TEXT DEFAULT '',
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW(),
        UNIQUE(plaza_id, student_id)
      );
    `);

    // Application files (adjuntos)
    await client.query(`
      CREATE TABLE IF NOT EXISTS application_files (
        id SERIAL PRIMARY KEY,
        application_id INTEGER REFERENCES applications(id) NOT NULL,
        filename TEXT NOT NULL,
        mimetype TEXT NOT NULL DEFAULT 'application/octet-stream',
        size INTEGER NOT NULL DEFAULT 0,
        data BYTEA NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Monitor assignments
    await client.query(`
      CREATE TABLE IF NOT EXISTS monitor_assignments (
        id SERIAL PRIMARY KEY,
        plaza_id INTEGER REFERENCES monitoria_plazas(id) NOT NULL,
        application_id INTEGER REFERENCES applications(id) NOT NULL,
        student_id INTEGER REFERENCES users(id) NOT NULL,
        docente_id INTEGER REFERENCES users(id) NOT NULL,
        subject TEXT NOT NULL,
        academic_period TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'Activo' CHECK (status IN ('Activo', 'Finalizado')),
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Sessions
    await client.query(`
      CREATE TABLE IF NOT EXISTS sessions (
        id SERIAL PRIMARY KEY,
        monitor_id INTEGER REFERENCES users(id) NOT NULL,
        student_id INTEGER REFERENCES users(id) NOT NULL,
        assignment_id INTEGER REFERENCES monitor_assignments(id) NOT NULL,
        topic TEXT NOT NULL,
        proposed_date DATE NOT NULL,
        proposed_time TIME NOT NULL DEFAULT '10:00',
        modality TEXT NOT NULL DEFAULT 'Presencial' CHECK (modality IN ('Presencial', 'Virtual')),
        location TEXT DEFAULT '',
        status TEXT NOT NULL DEFAULT 'Pendiente' CHECK (status IN ('Pendiente', 'Aceptada', 'Rechazada', 'Cancelada', 'Realizada')),
        rejection_reason TEXT DEFAULT '',
        cancellation_reason TEXT DEFAULT '',
        notes TEXT DEFAULT '',
        student_attended BOOLEAN DEFAULT FALSE,
        rating INTEGER CHECK (rating IS NULL OR (rating >= 1 AND rating <= 5)),
        rating_comment TEXT DEFAULT '',
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Notifications
    await client.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) NOT NULL,
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        is_read BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Add columns if they don't exist (for existing DBs)
    await client.query(`
      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'sessions' AND column_name = 'student_attended') THEN
          ALTER TABLE sessions ADD COLUMN student_attended BOOLEAN DEFAULT FALSE;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'sessions' AND column_name = 'rating') THEN
          ALTER TABLE sessions ADD COLUMN rating INTEGER CHECK (rating IS NULL OR (rating >= 1 AND rating <= 5));
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'sessions' AND column_name = 'rating_comment') THEN
          ALTER TABLE sessions ADD COLUMN rating_comment TEXT DEFAULT '';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'bio') THEN
          ALTER TABLE users ADD COLUMN bio TEXT DEFAULT '';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'roles') THEN
          ALTER TABLE users ADD COLUMN roles TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
        END IF;
      END $$;
    `);

    await client.query(`
      UPDATE users
      SET roles = CASE
        WHEN role = 'monitor' THEN ARRAY['estudiante', 'monitor']
        WHEN roles IS NULL OR cardinality(roles) = 0 THEN ARRAY[role]
        ELSE roles
      END
    `);

    await client.query('COMMIT');
    console.log('Database tables created successfully');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error creating tables:', err);
    throw err;
  } finally {
    client.release();
  }
}

export async function seedDatabase() {
  const { rows } = await pool.query('SELECT COUNT(*) as count FROM users');
  if (parseInt(rows[0].count) > 0) {
    console.log('Database already seeded, skipping...');
    return;
  }

  const bcrypt = await import('bcryptjs');
  const hash = (pw: string) => bcrypt.default.hashSync(pw, 10);

  await pool.query(`
    INSERT INTO users (name, email, password_hash, role, roles, student_id, gpa, phone, bio) VALUES
    ('Admin Sistema', 'admin@universidad.edu', $1, 'admin', ARRAY['admin'], NULL, NULL, '3001111111', 'Administrador del sistema'),
    ('Profesor Garcia', 'garcia@universidad.edu', $2, 'docente', ARRAY['docente'], NULL, NULL, '3002222222', 'Profesor de Matematicas y Fisica con 15 anios de experiencia'),
    ('Profesor Lopez', 'lopez@universidad.edu', $3, 'docente', ARRAY['docente'], NULL, NULL, '3003333333', 'Profesor de Programacion y Estructuras de Datos'),
    ('Carlos Perez', 'carlos@universidad.edu', $4, 'estudiante', ARRAY['estudiante'], 'EST001', 4.50, '3004444444', 'Estudiante de Ingenieria de Sistemas, semestre 5'),
    ('Maria Rodriguez', 'maria@universidad.edu', $5, 'estudiante', ARRAY['estudiante'], 'EST002', 4.20, '3005555555', 'Estudiante de Ingenieria Civil, semestre 4'),
    ('Juan Martinez', 'juan@universidad.edu', $6, 'estudiante', ARRAY['estudiante'], 'EST003', 3.80, '3006666666', 'Estudiante de Ingenieria Electronica, semestre 3'),
    ('Ana Torres', 'ana@universidad.edu', $7, 'monitor', ARRAY['estudiante', 'monitor'], 'EST004', 4.70, '3007777777', 'Monitora de Matematicas I, estudiante destacada'),
    ('Luis Sanchez', 'luis@universidad.edu', $8, 'monitor', ARRAY['estudiante', 'monitor'], 'EST005', 4.40, '3008888888', 'Monitor de Programacion, apasionado por la ensenanza')
  `, [hash('admin123'), hash('docente123'), hash('docente123'), hash('est123'), hash('est123'), hash('est123'), hash('mon123'), hash('mon123')]);

  await pool.query(`
    INSERT INTO monitoria_requests (docente_id, subject, academic_period, slots, justification, requirements, min_gpa, requires_passed_subject, status) VALUES
    (2, 'Matematicas I', '2025-2', 2, 'Se requieren monitores para apoyo en calculo diferencial', 'Haber aprobado la materia con nota mayor a 4.0', 4.00, TRUE, 'Aprobada'),
    (2, 'Fisica I', '2025-2', 1, 'Apoyo en laboratorios de mecanica', 'Haber aprobado Fisica I', 3.80, TRUE, 'Pendiente'),
    (3, 'Programacion I', '2025-2', 2, 'Apoyo en talleres de programacion basica', 'Conocimiento en Python', 3.50, TRUE, 'Aprobada'),
    (3, 'Estructuras de Datos', '2025-2', 1, 'Monitores para sesiones de repaso', 'Haber aprobado la materia', 4.00, TRUE, 'Rechazada')
  `, []);

  await pool.query(`
    UPDATE monitoria_requests SET rejection_reason = 'No hay presupuesto disponible para este periodo', status = 'Rechazada' WHERE subject = 'Estructuras de Datos' AND docente_id = 3
  `);

  await pool.query(`
    INSERT INTO monitoria_plazas (request_id, subject, academic_period, docente_id, requirements, min_gpa, requires_passed_subject, slots, status, open_date, close_date) VALUES
    (1, 'Matematicas I', '2025-2', 2, 'Haber aprobado la materia con nota mayor a 4.0', 4.00, TRUE, 2, 'Cerrada', '2025-01-15', '2025-02-15'),
    (3, 'Programacion I', '2025-2', 3, 'Conocimiento en Python', 3.50, TRUE, 2, 'Abierta', '2025-01-15', '2025-03-01')
  `);

  await pool.query(`
    INSERT INTO applications (plaza_id, student_id, documents, status, is_valid) VALUES
    (1, 4, 'Certificado de notas - Hoja de vida', 'Aceptada', TRUE),
    (1, 5, 'Certificado de notas - Hoja de vida', 'Rechazada', TRUE),
    (2, 4, 'Certificado de notas', 'En Evaluacion', TRUE),
    (2, 6, 'Certificado de notas - Hoja de vida', 'En Evaluacion', TRUE)
  `);

  await pool.query(`
    INSERT INTO monitor_assignments (plaza_id, application_id, student_id, docente_id, subject, academic_period, status) VALUES
    (1, 1, 7, 2, 'Matematicas I', '2025-2', 'Activo')
  `);

  // More sessions with ratings for stats
  await pool.query(`
    INSERT INTO sessions (monitor_id, student_id, assignment_id, topic, proposed_date, proposed_time, modality, location, status, student_attended, rating, rating_comment) VALUES
    (7, 4, 1, 'Limites y derivadas', '2025-02-20', '10:00', 'Presencial', 'Salon 301', 'Realizada', TRUE, 5, 'Excelente explicacion, muy claro'),
    (7, 5, 1, 'Integrales basicas', '2025-02-22', '14:00', 'Virtual', 'Zoom - Link', 'Realizada', TRUE, 4, 'Buena sesion, me ayudo mucho'),
    (7, 4, 1, 'Regla de L Hopital', '2025-02-25', '09:00', 'Presencial', 'Salon 302', 'Realizada', TRUE, 5, 'Ana explica de manera muy didactica'),
    (7, 5, 1, 'Sustitucion trigonometrica', '2025-03-01', '11:00', 'Presencial', 'Salon 301', 'Realizada', TRUE, 4, 'Mejoraria el tiempo de la sesion'),
    (7, 6, 1, 'Derivadas parciales', '2025-03-03', '15:00', 'Virtual', 'Zoom - Link', 'Realizada', TRUE, 3, 'Fue util pero me gustaria mas ejercicios'),
    (7, 4, 1, 'Optimizacion', '2025-03-05', '10:00', 'Presencial', 'Salon 303', 'Realizada', FALSE, NULL, ''),
    (7, 5, 1, 'Teorema fundamental del calculo', '2025-03-08', '14:00', 'Presencial', 'Salon 301', 'Aceptada', FALSE, NULL, ''),
    (7, 6, 1, 'Series y sucesiones', '2025-03-10', '09:00', 'Presencial', 'Salon 302', 'Pendiente', FALSE, NULL, '')
  `);

  await pool.query(`
    INSERT INTO notifications (user_id, title, message, is_read) VALUES
    (4, 'Postulacion Aceptada', 'Tu postulacion a Matematicas I ha sido aceptada. Felicidades!', TRUE),
    (5, 'Postulacion Rechazada', 'Tu postulacion a Matematicas I no fue seleccionada en esta ocasion.', TRUE),
    (6, 'Nueva plaza disponible', 'Se ha publicado una nueva plaza para Programacion I. Puedes postularte ahora.', FALSE),
    (7, 'Nueva sesion solicitada', 'Juan Martinez ha solicitado una sesion de monitoria sobre Series y sucesiones.', FALSE),
    (2, 'Solicitud Aprobada', 'Tu solicitud de plaza para Matematicas I ha sido aprobada por administracion.', TRUE),
    (4, 'Sesion realizada', 'La sesion de Optimizacion fue marcada como realizada pero no asististe.', FALSE),
    (7, 'Nueva calificacion', 'Carlos Perez califico tu sesion de Limites y derivadas con 5 estrellas.', TRUE)
  `);

  await pool.query(`
    INSERT INTO audit_log (user_id, action, entity_type, entity_id, details) VALUES
    (1, 'APROBAR_SOLICITUD', 'monitoria_requests', 1, 'Solicitud de Matematicas I aprobada'),
    (1, 'RECHAZAR_SOLICITUD', 'monitoria_requests', 4, 'Solicitud de Estructuras de Datos rechazada por presupuesto'),
    (2, 'CREAR_SOLICITUD', 'monitoria_requests', 1, 'Solicitud creada para Matematicas I'),
    (4, 'POSTULAR', 'applications', 1, 'Postulacion a plaza de Matematicas I'),
    (2, 'SELECCIONAR_MONITOR', 'monitor_assignments', 1, 'Ana Torres seleccionada como monitora'),
    (4, 'CALIFICAR_SESION', 'sessions', 1, 'Sesion calificada con 5 estrellas'),
    (5, 'CALIFICAR_SESION', 'sessions', 2, 'Sesion calificada con 4 estrellas')
  `);

  console.log('Seed data inserted successfully');
}
