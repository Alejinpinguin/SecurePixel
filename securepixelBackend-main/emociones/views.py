from django.shortcuts import render
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from .serializers import LandmarkInputSerializer, LandmarkResponseSerializer
from .models import Landmark

# Create your views here.
# Simulación de modelo de predicción
def predict_emotion(landmarks):
    # Aquí iría tu lógica real (ej: modelo.predict(features))
    # Por ahora retornamos una emoción ficticia
    if not landmarks:
        return "neutral"
    
    avg_z = sum(p['z'] for p in landmarks) / len(landmarks)
    if avg_z > 0.05:
        return "surprised"
    elif avg_z < -0.05:
        return "angry"
    return "happy"

@api_view(["POST"])
def emotion_analysis(request):
    serializer = LandmarkInputSerializer(data=request.data)
    if serializer.is_valid():
        landmarks = serializer.validated_data["landmarks"]
        predicted_emotion = predict_emotion(landmarks)

        # Opcional: guardar los puntos y la emoción
        for point in landmarks:
            Landmark.objects.create(
                x=point["x"],
                y=point["y"],
                z=point["z"],
                emotion=predicted_emotion
            )

        return Response({"emotion": predicted_emotion}, status=status.HTTP_200_OK)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
