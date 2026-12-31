import pandas as pd
import joblib

from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    classification_report,
    confusion_matrix,
    accuracy_score,
    roc_auc_score
)

# Load dataset
DATA_PATH = "ml-service/data/ai4i2020.csv"

df = pd.read_csv(DATA_PATH)

# Convert temperature from Kelvin to Celsius
df["Air temperature [C]"] = df["Air temperature [K]"] - 273.15
df["Process temperature [C]"] = df["Process temperature [K]"] - 273.15

# Select five sensor features
FEATURES = [
    "Air temperature [C]",
    "Process temperature [C]",
    "Rotational speed [rpm]",
    "Torque [Nm]",
    "Tool wear [min]"
]

X = df[FEATURES]
y = df["Machine failure"]

# Split dataset while preserving failure ratio
X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.20,
    random_state=42,
    stratify=y
)

print("Training records:", len(X_train))
print("Testing records:", len(X_test))

# Train Random Forest model
model = RandomForestClassifier(
    n_estimators=300,
    class_weight="balanced_subsample",
    min_samples_leaf=2,
    random_state=42,
    n_jobs=-1
)

print("\nTraining model...")
model.fit(X_train, y_train)

# Evaluate model
predictions = model.predict(X_test)
probabilities = model.predict_proba(X_test)[:, 1]

print("\nMODEL EVALUATION")
print("------------------------------")

print("Accuracy:", round(accuracy_score(y_test, predictions) * 100, 2), "%")
print("ROC-AUC:", round(roc_auc_score(y_test, probabilities), 4))

print("\nClassification Report:")
print(
    classification_report(
        y_test,
        predictions,
        target_names=["No Failure", "Failure"],
        zero_division=0
    )
)

print("Confusion Matrix:")
print(confusion_matrix(y_test, predictions))

# Save model and feature information
joblib.dump(
    {
        "model": model,
        "features": FEATURES,
        "version": "1.0.0",
        "threshold": 0.5
    },
    "ml-service/model.joblib"
)

print("\nModel saved successfully: ml-service/model.joblib")
