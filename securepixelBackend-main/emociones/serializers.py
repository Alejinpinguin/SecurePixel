from rest_framework import serializers
from .models import Landmark

class SingleLandmarkSerializer(serializers.Serializer):
    x = serializers.FloatField()
    y = serializers.FloatField()
    z = serializers.FloatField()

class LandmarkInputSerializer(serializers.Serializer):
    landmarks = SingleLandmarkSerializer(many=True)

class LandmarkResponseSerializer(serializers.Serializer):
    emotion = serializers.CharField()
