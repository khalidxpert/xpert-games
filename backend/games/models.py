from django.db import models
from django.contrib.auth.models import User


class Score(models.Model):
    GAME_CHOICES = [
        ('snake', 'Snake'), ('tetris', 'Tetris'), ('platformer', 'Platformer'),
        ('fighter', 'Fighter'), ('uno', 'UNO'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='game_scores')
    game = models.CharField(max_length=15, choices=GAME_CHOICES)
    score = models.IntegerField(default=0)
    achieved_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-score']

    def __str__(self):
        return f'{self.user.username} - {self.game} - {self.score}'


class MatchQueue(models.Model):
    """Simple polling-based matchmaking - one waiting entry per user per game."""
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='game_queue_entries')
    game = models.CharField(max_length=15, default='tetris')
    room_name = models.CharField(max_length=64, blank=True)
    seed = models.IntegerField(default=0)
    opponent_username = models.CharField(max_length=150, blank=True)
    matched = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'game')
