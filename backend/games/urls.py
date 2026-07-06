from django.urls import path
from . import views

urlpatterns = [
    path('submit/', views.submit_score, name='games-submit-score'),
    path('leaderboard/<str:game>/', views.leaderboard, name='games-leaderboard'),
    path('my-bests/', views.my_bests, name='games-my-bests'),
    path('find-match/', views.find_match, name='games-find-match'),
    path('cancel-match/', views.cancel_match, name='games-cancel-match'),
]
