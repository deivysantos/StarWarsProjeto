const API_BASE = "/api/starwars";
const el = (id) => document.getElementById(id);

const state = { category: "people", query: "", next: null, prev: null, lastData: null };

function getIdFromSwapiUrl(url) {
    const m = String(url || "").match(/\/(\d+)\/?$/);
    return m ? m[1] : null;
}

function imageFor(category, item) {
    const id = getIdFromSwapiUrl(item?.url);
    if (!id) return null;

    const base = "https://starwars-visualguide.com/assets/img";
    const map = {
        people: "characters",
        starships: "starships",
        planets: "planets",
        species: "species",
        vehicles: "vehicles",
        films: "films",
    };

    const folder = map[category];
    return folder ? `${base}/${folder}/${id}.jpg` : null;
}

function emojiFor(category) {
    return (
        {
            people: "🧑‍🚀",
            films: "🎬",
            starships: "🚀",
            planets: "🪐",
            species: "👽",
            vehicles: "🛻",
        }[category] || "✨"
    );
}

function setLoading(isLoading) {
    const btn = el("btnSearch");
    if (!btn) return;
    btn.disabled = isLoading;
    btn.querySelector(".btnText").textContent = isLoading ? "Buscando..." : "Buscar";
    btn.querySelector(".spinner").style.display = isLoading ? "inline-block" : "none";
}

function setStatus(msg, kind = "info") {
    const s = el("status");
    if (!s) return;
    s.textContent = msg;
    s.style.color = kind === "error" ? "rgba(239,68,68,.95)" : "rgba(231,238,252,.72)";
}

function setPager(prev, next) {
    el("btnPrev").disabled = !prev;
    el("btnNext").disabled = !next;
}

function chip(text) {
    const d = document.createElement("div");
    d.className = "chip";
    d.textContent = text;
    return d;
}

function renderChips() {
    const chips = el("chips");
    chips.innerHTML = "";
    chips.appendChild(chip(`Categoria: ${state.category}`));
    chips.appendChild(chip(`Busca: ${state.query || "(vazio)"}`));
    chips.appendChild(chip(`Expand: ${el("expand").checked ? "sim" : "não"}`));
}

function pickTitle(item) {
    return item?.name || item?.title || "Sem título";
}

function summarize(category, item) {
    if (category === "people")
        return [
            ["Altura", item.height ? `${item.height} cm` : "-"],
            ["Gênero", item.gender || "-"],
            ["Nascimento", item.birth_year || "-"],
        ];
    if (category === "films")
        return [
            ["Diretor", item.director || "-"],
            ["Produtor", item.producer || "-"],
            ["Lançamento", item.release_date || "-"],
        ];
    if (category === "starships")
        return [
            ["Modelo", item.model || "-"],
            ["Classe", item.starship_class || "-"],
            ["Hyperdrive", item.hyperdrive_rating || "-"],
        ];
    if (category === "planets")
        return [
            ["Clima", item.climate || "-"],
            ["Terreno", item.terrain || "-"],
            ["População", item.population || "-"],
        ];
    if (category === "species")
        return [
            ["Classificação", item.classification || "-"],
            ["Língua", item.language || "-"],
            ["Altura média", item.average_height || "-"],
        ];
    if (category === "vehicles")
        return [
            ["Modelo", item.model || "-"],
            ["Classe", item.vehicle_class || "-"],
            ["Fabricante", item.manufacturer || "-"],
        ];
    return [];
}

function openModal(category, item) {
    el("modalTitle").textContent = pickTitle(item);
    el("modalSubtitle").textContent = `Categoria: ${category}`;
    el("modalBody").textContent = JSON.stringify(item, null, 2);
    el("modal").classList.remove("hidden");
}

function closeModal() {
    el("modal").classList.add("hidden");
}

function renderGrid(category, results) {
    const grid = el("grid");
    const empty = el("empty");
    grid.innerHTML = "";

    if (!results || results.length === 0) {
        empty.classList.remove("hidden");
        return;
    }
    empty.classList.add("hidden");

    results.forEach((item) => {
        const c = document.createElement("div");
        c.className = "card";

        const thumb = document.createElement("div");
        thumb.className = "thumb";

        const imgUrl = imageFor(category, item);
        if (imgUrl) {
            const img = document.createElement("img");
            img.alt = pickTitle(item);
            img.loading = "lazy";
            img.src = imgUrl;
            img.onerror = () => {
                img.remove();
                const ph = document.createElement("div");
                ph.className = "thumbPlaceholder";
                ph.textContent = emojiFor(category);
                thumb.appendChild(ph);
            };
            thumb.appendChild(img);
        } else {
            const ph = document.createElement("div");
            ph.className = "thumbPlaceholder";
            ph.textContent = emojiFor(category);
            thumb.appendChild(ph);
        }
        c.appendChild(thumb);

        const title = document.createElement("h3");
        title.className = "cardTitle";
        title.textContent = pickTitle(item);
        c.appendChild(title);

        summarize(category, item).forEach(([k, v]) => {
            const row = document.createElement("div");
            row.className = "kv";

            const kk = document.createElement("div");
            kk.className = "k";
            kk.textContent = k;

            const vv = document.createElement("div");
            vv.className = "v";
            vv.textContent = String(v);

            row.appendChild(kk);
            row.appendChild(vv);
            c.appendChild(row);
        });

        const badge = document.createElement("div");
        badge.className = "badge";
        badge.textContent = "Clique para ver detalhes";
        c.appendChild(badge);

        c.addEventListener("click", () => openModal(category, item));
        grid.appendChild(c);
    });
}

async function fetchPage(url) {
    setLoading(true);
    setStatus("Buscando...");
    try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();

        state.lastData = data;
        state.next = data.next || null;
        state.prev = data.previous || null;

        setPager(state.prev, state.next);
        renderChips();

        const results = Array.isArray(data.results) ? (data.results || []) : [data];
        renderGrid(state.category, results);

        setStatus(`Resultados: ${data.count ?? results.length}`);
    } catch (err) {
        console.error(err);
        setStatus("Erro ao buscar.", "error");
        el("grid").innerHTML = "";
        el("empty").classList.remove("hidden");
    } finally {
        setLoading(false);
    }
}

function buildUrl() {
    const catSelected = el("category").value;
    const q = el("query").value.trim();
    const expand = el("expand").checked ? "1" : "0";

    const m = q.match(/^([a-z]+)\/(\d+)$/i);
    if (m) {
        const cat2 = m[1].toLowerCase();
        const id = m[2];
        state.category = cat2;
        state.query = q;
        el("category").value = cat2;
        return `${API_BASE}/${cat2}/${id}/?expand=${expand}`;
    }

    if (/^\d+$/.test(q)) {
        state.category = catSelected;
        state.query = q;
        return `${API_BASE}/${catSelected}/${q}/?expand=${expand}`;
    }

    state.category = catSelected;
    state.query = q;
    return `${API_BASE}/${catSelected}/?search=${encodeURIComponent(q)}&expand=${expand}`;
}

function doSearch() {
    fetchPage(buildUrl());
}

function wire() {
    el("btnSearch").addEventListener("click", doSearch);
    el("query").addEventListener("keydown", (e) => {
        if (e.key === "Enter") doSearch();
    });

    el("btnPrev").addEventListener("click", () => state.prev && fetchPage(state.prev));
    el("btnNext").addEventListener("click", () => state.next && fetchPage(state.next));

    el("btnAbout").addEventListener("click", () => {
        openModal("sobre", {
            como_usa: "Busque por nome, por ID (1) ou categoria/ID (people/1).",
            expand: "Marque expand para resolver links (homeworld, films…).",
            imagens: "Imagens vêm do Star Wars Visual Guide (fallback emoji).",
        });
    });

    el("modalClose").addEventListener("click", closeModal);
    el("modalX").addEventListener("click", closeModal);
    document.addEventListener("keydown", (e) => e.key === "Escape" && closeModal());
}

wire();
