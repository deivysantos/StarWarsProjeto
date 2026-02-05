import requests
from django.shortcuts import render
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

SWAPI_BASE = "https://swapi.dev/api"
VALID_CATEGORIES = {"people", "films", "starships", "planets", "species", "vehicles"}

# Quais campos "URL ou lista de URLs" vamos expandir por categoria
EXPAND_FIELDS = {
    "people": ["homeworld", "films", "species", "vehicles", "starships"],
    "films": ["characters", "planets", "species", "starships", "vehicles"],
    "planets": ["residents", "films"],
    "starships": ["pilots", "films"],
    "vehicles": ["pilots", "films"],
    "species": ["people", "films", "homeworld"],
}

def home(request):
    return render(request, "index.html")


def _get_json(url, params=None):
    r = requests.get(url, params=params, timeout=10)
    r.raise_for_status()
    return r.json()


def _expand_links(category: str, data: dict, max_items_per_list: int = 6):
    """
    Expande alguns campos do retorno (URLs ou lista de URLs) buscando os recursos
    e substituindo por objetos JSON (ou lista de objetos).
    """
    fields = EXPAND_FIELDS.get(category, [])
    expanded = {}

    for field in fields:
        if field not in data or not data[field]:
            continue

        try:
            # Campo simples com URL
            if isinstance(data[field], str) and data[field].startswith("http"):
                expanded[field] = _get_json(data[field])
                continue

            # Lista de URLs
            if isinstance(data[field], list):
                urls = [u for u in data[field] if isinstance(u, str) and u.startswith("http")]
                urls = urls[:max_items_per_list]  # limita para não ficar pesado
                expanded[field] = [_get_json(u) for u in urls]
                # (opcional) informar que foi truncado
                if len(data[field]) > len(urls):
                    expanded[f"{field}__truncated"] = True
                continue
        except requests.RequestException:
            # Se falhar expandir algum link, não derruba a resposta inteira
            expanded[field] = {"error": "falha ao expandir", "value": data[field]}

    # Retorna uma cópia com campo extra "__expanded"
    out = dict(data)
    out["__expanded"] = expanded
    return out


class SwapiProxyView(APIView):
    """
    Suporta:
      - Listagem/busca: GET /api/starwars/<category>/?search=Luke
      - Detalhe por ID: GET /api/starwars/<category>/<id>/
      - Expand: ?expand=1
    """

    def get(self, request, category, item_id=None):
        if category not in VALID_CATEGORIES:
            return Response(
                {"error": "Categoria inválida", "valid": sorted(VALID_CATEGORIES)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        expand = request.GET.get("expand") in ("1", "true", "yes")

        try:
            # Detalhe por ID
            if item_id is not None:
                url = f"{SWAPI_BASE}/{category}/{item_id}/"
                data = _get_json(url)
                if expand:
                    data = _expand_links(category, data)
                return Response(data)

            # Busca/lista
            search = request.GET.get("search")
            url = f"{SWAPI_BASE}/{category}/"
            params = {"search": search} if search else {}
            data = _get_json(url, params=params)

            if expand and isinstance(data, dict) and "results" in data:
                # Expande somente os primeiros resultados para evitar peso
                results = data.get("results") or []
                data["results"] = [_expand_links(category, r) for r in results[:6]]
                if len(results) > 6:
                    data["results__truncated"] = True

            return Response(data)

        except requests.HTTPError as e:
            # Ex: ID não existe → 404 na SWAPI
            return Response(
                {"error": "SWAPI retornou erro", "detail": str(e)},
                status=status.HTTP_502_BAD_GATEWAY,
            )
        except requests.RequestException as e:
            return Response(
                {"error": "Erro ao acessar SWAPI", "detail": str(e)},
                status=status.HTTP_502_BAD_GATEWAY,
            )
