from django.urls import path
from . import views

urlpatterns = [
    path("emotion-analysis/", views.emotion_analysis, name="emotion-analysis"),
]
