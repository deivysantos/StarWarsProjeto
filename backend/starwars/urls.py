from django.urls import path
from .views import SwapiProxyView

urlpatterns = [
    path("<str:category>/", SwapiProxyView.as_view()),
    path("<str:category>/<int:item_id>/", SwapiProxyView.as_view()),
]
