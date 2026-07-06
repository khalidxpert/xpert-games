from django.db.models import Max
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
import random
import uuid

from .models import Score, MatchQueue


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def submit_score(request):
    game = request.data.get('game')
    score = request.data.get('score', 0)

    valid_games = [g[0] for g in Score.GAME_CHOICES]
    if game not in valid_games:
        return Response({'error': 'Invalid game'}, status=400)

    try:
        score = int(score)
    except (TypeError, ValueError):
        return Response({'error': 'Invalid score'}, status=400)

    Score.objects.create(user=request.user, game=game, score=score)

    best = Score.objects.filter(user=request.user, game=game).aggregate(best=Max('score'))['best']
    return Response({'success': True, 'personal_best': best})


@api_view(['GET'])
@permission_classes([AllowAny])
def leaderboard(request, game):
    valid_games = [g[0] for g in Score.GAME_CHOICES]
    if game not in valid_games:
        return Response({'error': 'Invalid game'}, status=400)

    # Best score per user for this game
    best_scores = {}
    for s in Score.objects.filter(game=game).select_related('user').order_by('-score'):
        if s.user.username not in best_scores:
            best_scores[s.user.username] = s.score

    top = sorted(best_scores.items(), key=lambda x: -x[1])[:20]
    return Response({'leaderboard': [{'username': u, 'score': sc} for u, sc in top]})


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def my_bests(request):
    valid_games = [g[0] for g in Score.GAME_CHOICES]
    data = {}
    for game in valid_games:
        best = Score.objects.filter(user=request.user, game=game).aggregate(best=Max('score'))['best']
        data[game] = best or 0
    return Response(data)


# ==================== MATCHMAKING (polling-based) ====================

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def find_match(request):
    game = request.data.get('game', 'tetris')

    # Already have a queue entry? Return its current state.
    existing = MatchQueue.objects.filter(user=request.user, game=game).first()
    if existing:
        if existing.matched:
            return Response({'matched': True, 'room': existing.room_name, 'seed': existing.seed, 'opponent': existing.opponent_username})
        return Response({'matched': False, 'waiting': True})

    # Look for someone else already waiting (not matched, not self)
    waiting = MatchQueue.objects.filter(game=game, matched=False).exclude(user=request.user).order_by('created_at').first()

    if waiting:
        room_name = f'tetris_{uuid.uuid4().hex[:12]}'
        seed = random.randint(1, 2_000_000_000)

        waiting.matched = True
        waiting.room_name = room_name
        waiting.seed = seed
        waiting.opponent_username = request.user.username
        waiting.save()

        MatchQueue.objects.create(
            user=request.user, game=game, room_name=room_name, seed=seed,
            opponent_username=waiting.user.username, matched=True,
        )
        return Response({'matched': True, 'room': room_name, 'seed': seed, 'opponent': waiting.user.username})

    MatchQueue.objects.create(user=request.user, game=game)
    return Response({'matched': False, 'waiting': True})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def cancel_match(request):
    game = request.data.get('game', 'tetris')
    MatchQueue.objects.filter(user=request.user, game=game).delete()
    return Response({'success': True})
