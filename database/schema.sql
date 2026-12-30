
-- =====================================
-- MAINTAINX AI DATABASE SCHEMA
-- =====================================

-- 1. USERS
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role VARCHAR(20) DEFAULT 'operator',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. PASSWORD RESET OTP
CREATE TABLE IF NOT EXISTS password_reset_otps (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    otp_hash TEXT NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    attempts INTEGER DEFAULT 0,
    used BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. MACHINES
CREATE TABLE IF NOT EXISTS machines (
    id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    machine_type VARCHAR(100),
    location VARCHAR(150),
    status VARCHAR(30) DEFAULT 'healthy',
    installation_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. SENSOR READINGS
CREATE TABLE IF NOT EXISTS sensor_readings (
    id SERIAL PRIMARY KEY,
    machine_id INTEGER REFERENCES machines(id) ON DELETE CASCADE,
    air_temperature FLOAT NOT NULL,
    process_temperature FLOAT NOT NULL,
    rpm FLOAT NOT NULL,
    torque FLOAT NOT NULL,
    tool_wear FLOAT NOT NULL,
    source VARCHAR(30) DEFAULT 'simulated',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. PREDICTIONS
CREATE TABLE IF NOT EXISTS predictions (
    id SERIAL PRIMARY KEY,
    machine_id INTEGER REFERENCES machines(id) ON DELETE CASCADE,
    failure_score FLOAT,
    risk_level VARCHAR(30),
    model_version VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. ALERTS
CREATE TABLE IF NOT EXISTS alerts (
    id SERIAL PRIMARY KEY,
    machine_id INTEGER REFERENCES machines(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    severity VARCHAR(30),
    status VARCHAR(30) DEFAULT 'open',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 7. MAINTENANCE HISTORY
CREATE TABLE IF NOT EXISTS maintenance (
    id SERIAL PRIMARY KEY,
    machine_id INTEGER REFERENCES machines(id) ON DELETE CASCADE,
    problem TEXT NOT NULL,
    action_taken TEXT,
    technician_name VARCHAR(100),
    status VARCHAR(30) DEFAULT 'completed',
    maintenance_date DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- INDEXES
CREATE INDEX IF NOT EXISTS idx_sensor_machine
ON sensor_readings(machine_id);

CREATE INDEX IF NOT EXISTS idx_prediction_machine
ON predictions(machine_id);

CREATE INDEX IF NOT EXISTS idx_alert_machine
ON alerts(machine_id);

CREATE INDEX IF NOT EXISTS idx_maintenance_machine
ON maintenance(machine_id);
