# MaintainX AI – Intelligent Predictive Maintenance System

**An AI-powered industrial machine monitoring and predictive maintenance platform.**

MaintainX AI helps monitor industrial machines, analyze sensor readings, predict potential machine failures using Machine Learning, and manage maintenance alerts through a centralized dashboard.

## 🚀 Live Demo

| Service           | Link                                                                                         |
| ----------------- | -------------------------------------------------------------------------------------------- |
| Frontend          | [https://maintainx-frontend.onrender.com](https://maintainx-frontend.onrender.com)           |
| Backend API       | [https://maintainx-backend-sfhr.onrender.com](https://maintainx-backend-sfhr.onrender.com)   |
| ML Service        | [https://maintainx-ml-service.onrender.com](https://maintainx-ml-service.onrender.com)       |
| GitHub Repository | [https://github.com/CodeNexus456/MaintainX-AI](https://github.com/CodeNexus456/MaintainX-AI) |

## ✨ Key Features

- **Dashboard:** Monitor machine health, critical machines, alerts and system statistics.
- **Machine Management:** Add, update, view and delete machine records.
- **Predictive Analysis:** Predict machine failure probability using trained ML models.
- **Sensor Monitoring:** Analyze air temperature, process temperature, rotational speed, torque and tool wear.
- **Alert Management:** Create, track, acknowledge and resolve machine alerts.
- **Automatic ML Alerts:** Generate alerts based on predicted failure risk.
- **Maintenance Management:** Maintain machine maintenance records and history.
- **Authentication:** User signup, login, logout and current-user verification.
- **Password Recovery:** OTP-based password reset workflow.

## 🛠️ Technology Stack

| Component        | Technologies                |
| ---------------- | --------------------------- |
| Frontend         | HTML5, CSS3, JavaScript     |
| Backend          | Node.js, Express.js         |
| Database         | PostgreSQL                  |
| Machine Learning | Python, Flask, Scikit-learn |
| Data Processing  | NumPy, Pandas, SciPy        |
| Model Storage    | Joblib                      |
| Authentication   | JWT, bcryptjs               |
| Deployment       | Render                      |
| Version Control  | Git, GitHub                 |

## 🏗️ System Architecture

```text
             USER
               |
               v
       FRONTEND APPLICATION
        HTML / CSS / JS
               |
               v
       NODE.JS + EXPRESS API
               |
       +-------+--------+
       |                |
       v                v
  PostgreSQL       PYTHON ML SERVICE
   DATABASE         Flask API
       |                |
       |                v
       |          Trained ML Model
       |            model.joblib
       |                |
       +-------<--------+
               |
               v
       PREDICTION RESULT
               |
               v
       DASHBOARD & ALERTS
```

## 🤖 Machine Learning Workflow

MaintainX AI uses a trained classification model to estimate machine failure probability.

**Input sensor parameters:**

1. Air Temperature (°C)
2. Process Temperature (°C)
3. Rotational Speed (RPM)
4. Torque (Nm)
5. Tool Wear (minutes)

**Prediction process:**

1. Receive sensor readings from the backend.
2. Validate and preprocess input data.
3. Arrange features according to the trained model.
4. Calculate failure probability using `predict_proba()`.
5. Generate a predicted failure class.
6. Classify machine risk.

**Risk classification:**

| Failure Probability | Risk Level |
| ------------------- | ---------- |
| Below 30%           | Low        |
| 30% – Below 60%     | Medium     |
| 60% or above        | Critical   |

The backend stores prediction results and sensor readings in PostgreSQL and can automatically generate machine alerts.

## 📁 Project Structure

```text
MaintainX-AI/
│
├── assets/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── server.js
│   └── package.json
│
├── css/
├── js/
│
├── database/
│   └── schema.sql
│
├── ml-service/
│   ├── app.py
│   ├── model.joblib
│   └── requirements.txt
│
├── index.html
├── login.html
├── signup.html
├── machines.html
├── alerts.html
├── predictions.html
├── monitoring.html
├── maintenance.html
├── forgot-password.html
└── reset-password.html
```

## ⚙️ Local Installation

### 1. Clone the repository

```bash
git clone https://github.com/CodeNexus456/MaintainX-AI.git

cd MaintainX-AI
```

### 2. Configure PostgreSQL

Create a PostgreSQL database named:

```sql
CREATE DATABASE maintainx_ai;
```

Run the database schema:

```bash
psql -d maintainx_ai -f database/schema.sql
```

### 3. Configure the backend

```bash
cd backend
npm install
```

Create a `.env` file inside the backend directory:

```env
PORT=5000
NODE_ENV=development

DATABASE_URL=your_postgresql_connection_string

JWT_SECRET=your_secure_secret
JWT_EXPIRES_IN=1d

FRONTEND_URL=http://localhost:5500

ML_SERVICE_URL=http://127.0.0.1:8000
```

Use your own database credentials and secure JWT secret. Never commit `.env` files.

Start the backend:

```bash
npm run dev
```

### 4. Configure the Machine Learning service

Open another terminal:

```bash
cd ml-service
```

Create and activate a virtual environment:

```bash
python3 -m venv venv

source venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Ensure `model.joblib` is present in the `ml-service` directory.

Start the ML service:

```bash
python app.py
```

The ML service runs locally on port 8000.

### 5. Run the frontend

Open the project root in VS Code and launch the frontend using the Live Server extension.

Ensure the frontend API configuration points to your local backend.

## 🔌 API Documentation

Base URL:

```text
https://maintainx-backend-sfhr.onrender.com
```

### Authentication

| Method | Endpoint           | Description      |
| ------ | ------------------ | ---------------- |
| POST   | `/api/auth/signup` | Register user    |
| POST   | `/api/auth/login`  | Login            |
| POST   | `/api/auth/logout` | Logout           |
| GET    | `/api/auth/me`     | Get current user |

### Machine Management

| Method | Endpoint            | Description    |
| ------ | ------------------- | -------------- |
| GET    | `/api/machines`     | Get machines   |
| POST   | `/api/machines`     | Add machine    |
| PUT    | `/api/machines/:id` | Update machine |
| DELETE | `/api/machines/:id` | Delete machine |

### Alert Management

| Method | Endpoint                   | Description        |
| ------ | -------------------------- | ------------------ |
| GET    | `/api/alerts`              | Get alerts         |
| POST   | `/api/alerts`              | Create alert       |
| PUT    | `/api/alerts/:id`          | Update alert       |
| DELETE | `/api/alerts/:id`          | Delete alert       |
| GET    | `/api/alerts/unread-count` | Get unread count   |
| PATCH  | `/api/alerts/read-all`     | Mark all as read   |
| PATCH  | `/api/alerts/:id/read`     | Mark alert as read |

### Predictive Analysis

| Method | Endpoint                   | Description            |
| ------ | -------------------------- | ---------------------- |
| POST   | `/api/predictions`         | Generate prediction    |
| GET    | `/api/predictions/history` | Get prediction history |

### Sensor Monitoring

| Method | Endpoint       | Description         |
| ------ | -------------- | ------------------- |
| POST   | `/api/sensors` | Add sensor reading  |
| GET    | `/api/sensors` | Get sensor readings |

### Health Checks

| Method | Endpoint              | Description            |
| ------ | --------------------- | ---------------------- |
| GET    | `/api/health`         | Backend health         |
| GET    | `/api/db-test`        | Database connectivity  |
| GET    | ML service `/health`  | ML service health      |
| POST   | ML service `/predict` | Generate ML prediction |

## 🗄️ Database Design

PostgreSQL database includes seven primary tables:

- `users`
- `password_reset_otps`
- `machines`
- `sensor_readings`
- `predictions`
- `alerts`
- `maintenance`

Machine-related records use foreign-key relationships to maintain data consistency.

## 🔐 Security

- Password hashing using bcryptjs.
- JWT-based authentication.
- HTTP security headers using Helmet.
- CORS configuration.
- Server-side input validation.
- Protected prediction routes.
- Environment-based configuration for sensitive credentials.

## ☁️ Deployment

The application is deployed using Render:

- Frontend: Static web application.
- Backend: Node.js Express web service.
- ML Service: Python Flask application.
- Database: PostgreSQL.

## 🧪 Testing

The following manual regression and production checks have been performed:

- User authentication.
- Dashboard functionality.
- Machine management.
- Alert management.
- Predictive analysis.
- Monitoring.
- Maintenance management.
- Backend health check.
- ML service health check.
- PostgreSQL connectivity.
- Backend-to-ML prediction integration.
- Prediction history verification.

## 📸 Screenshots

Add screenshots of your actual application here:

- Dashboard
- Machine Management
- Alerts Management
- Predictive Analysis
- Monitoring
- Maintenance Management

## 🔮 Future Improvements

- Real-time sensor integration with IoT devices.
- Advanced predictive maintenance models.
- Machine performance analytics.
- Maintenance scheduling automation.
- Advanced historical trend visualization.
- Email and notification integration.

## 👨‍💻 Developer

**Suraj Kumar**

B.Tech – Computer Science and Engineering

University of Lucknow

GitHub: [https://github.com/**CodeNexus456**](https://github.com/CodeNexus456)

Project Repository: [https://github.com/CodeNexus456/MaintainX-AI](https://github.com/CodeNexus456/MaintainX-AI)

---

**MaintainX AI – Making Industrial Maintenance Smarter with Machine Learning.**
