from django.urls import path
from .views import SwapiProxyView, home

urlpatterns = [
    path("", home),                
    path("<str:category>/", SwapiProxyView.as_view()), 
    path("<str:category>/<int:item_id>/", SwapiProxyView.as_view()),
]

