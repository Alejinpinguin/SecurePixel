from django.db import models

# Create your models here.
class Landmark(models.Model):
    x = models.FloatField()
    y = models.FloatField()
    z = models.FloatField()
    timestamp = models.DateTimeField(auto_now_add=True)
    emotion = models.CharField(max_length=50, blank=True, null=True)

    def __str__(self):
        return f"({self.x:.2f}, {self.y:.2f}, {self.z:.2f}) - {self.emotion or 'Unknown'}"
