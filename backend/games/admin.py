from django.contrib import admin
from .models import Score, MatchQueue


@admin.register(Score)
class ScoreAdmin(admin.ModelAdmin):
    list_display = ('user', 'game', 'score', 'achieved_at')
    list_filter = ('game',)
    search_fields = ('user__username',)


@admin.register(MatchQueue)
class MatchQueueAdmin(admin.ModelAdmin):
    list_display = ('user', 'game', 'matched', 'opponent_username', 'room_name', 'created_at')
    list_filter = ('game', 'matched')
