from flask import Flask, request, jsonify
import joblib
import pandas as pd
import math
import os

app = Flask(__name__)

MODEL_PATH = os.path.join(os.path.dirname(__file__), "model.joblib")

# Load trained model
saved_data = joblib.load(MODEL_PATH)

model = saved_data["model"]
FEATURES = saved_data["features"]
MODEL_VERSION = saved_data["version"]
THRESHOLD = saved_data["threshold"]


@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "success": True,
        "message": "MaintainX AI ML Service is running",
        "model_version": MODEL_VERSION
    })


@app.route("/predict", methods=["POST"])
def predict():
    try:
        data = request.get_json(silent=True)

        if not isinstance(data, dict):
            return jsonify({
                "success": False,
                "message": "Please provide valid JSON data"
            }), 400

        required_fields = [
            "air_temperature",
            "process_temperature",
            "rpm",
            "torque",
            "tool_wear"
        ]

        missing_fields = [
            field for field in required_fields
            if field not in data
        ]

        if missing_fields:
            return jsonify({
                "success": False,
                "message": "Missing sensor fields",
                "missing_fields": missing_fields
            }), 400

        values = {}

        for field in required_fields:
            try:
                value = float(data[field])
            except (TypeError, ValueError):
                return jsonify({
                    "success": False,
                    "message": f"{field} must be a number"
                }), 400

            if not math.isfinite(value):
                return jsonify({
                    "success": False,
                    "message": f"{field} must be a finite number"
                }), 400

            values[field] = value

        # Match the training feature names and order
        input_data = pd.DataFrame([{
            "Air temperature [C]": values["air_temperature"],
            "Process temperature [C]": values["process_temperature"],
            "Rotational speed [rpm]": values["rpm"],
            "Torque [Nm]": values["torque"],
            "Tool wear [min]": values["tool_wear"]
        }], columns=FEATURES)

                # Calculate failure probability
        failure_score = float(
            model.predict_proba(input_data)[0][1]
        ) * 100

        predicted_class = int(model.predict(input_data)[0])

        # Classify machine risk
        if failure_score >= 60:
            risk_level = "Critical"
        elif failure_score >= 30:
            risk_level = "Medium"
        else:
            risk_level = "Low"
            
        return jsonify({
            "success": True,
            "prediction": predicted_class,
            "failure_score": round(failure_score, 2),
            "risk_level": risk_level,
            "model_version": MODEL_VERSION,
            "message": (
                "Failure pattern detected"
                if predicted_class == 1
                else "No failure pattern detected"
            )
        })

    except Exception as error:
        app.logger.exception("Prediction error")

        return jsonify({
            "success": False,
            "message": "Unable to generate prediction"
        }), 500


if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=8000,
        debug=False
    )
