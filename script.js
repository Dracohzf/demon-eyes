
const CATALOG_URL =
    "https://raw.githubusercontent.com/Dracohzf/osint-brazuca/refs/heads/main/data/index.json";

const elements = {
    search: document.getElementById("search-input"),
    category: document.getElementById("category-filter"),
    type: document.getElementById("type-filter"),
    list: document.getElementById("sources-list"),
    count: document.getElementById("results-count"),
    total: document.getElementById("total-fontes"),
    categories: document.getElementById("total-categorias"),
    status: document.getElementById("status-catalogo")
};

let sources = [];

function normalize(value) {
    return String(value || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
}

function validURL(value) {
    try {
        const url = new URL(value);
        return url.protocol === "https:" || url.protocol === "http:";
    } catch {
        return false;
    }
}

function createCategories() {
    const categories = [
        ...new Set(
            sources
                .map(item => item.categoria)
                .filter(Boolean)
        )
    ].sort((a, b) => a.localeCompare(b, "pt-BR"));

    elements.category.innerHTML =
        '<option value="">Todas as categorias</option>';

    categories.forEach(category => {
        const option = document.createElement("option");
        option.value = category;
        option.textContent = category;
        elements.category.appendChild(option);
    });

    elements.categories.textContent = categories.length;
}

function createCard(source) {
    const card = document.createElement("article");
    card.className = "source-card";

    const category = document.createElement("span");
    category.className = "source-category";
    category.textContent = source.categoria || "Sem categoria";

    const title = document.createElement("h3");
    title.textContent = source.fonte || "Fonte sem nome";

    const description = document.createElement("p");
    description.textContent =
        source.descricao || "Sem descrição disponível.";

    card.append(category, title, description);

    const details = document.createElement("p");
    details.style.marginTop = "10px";

    const region = source.tipo_fonte || "Não informado";
    const state = source.uf ? ` • ${source.uf}` : "";

    details.textContent =
        `Abrangência: ${region}${state}`;

    card.appendChild(details);

    if (validURL(source.url)) {
        const link = document.createElement("a");

        link.className = "source-link";
        link.href = source.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "ACESSAR FONTE ↗";

        card.appendChild(link);
    }

    return card;
}

function renderSources() {
    const term = normalize(elements.search.value);
    const category = elements.category.value;
    const type = elements.type.value;

    const filtered = sources.filter(source => {
        const searchable = normalize([
            source.fonte,
            source.categoria,
            source.descricao,
            source.tipo_fonte,
            source.uf
        ].join(" "));

        const matchesSearch = searchable.includes(term);
        const matchesCategory =
            !category || source.categoria === category;
        const matchesType =
            !type || source.tipo_fonte === type;

        return matchesSearch &&
            matchesCategory &&
            matchesType;
    });

    elements.list.replaceChildren();

    elements.count.textContent =
        `${filtered.length} fonte(s) encontrada(s)`;

    if (filtered.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent =
            "Nenhuma fonte encontrada. Tente outros filtros.";

        elements.list.appendChild(empty);
        return;
    }

    const fragment = document.createDocumentFragment();

    filtered.slice(0, 150).forEach(source => {
        fragment.appendChild(createCard(source));
    });

    elements.list.appendChild(fragment);

    if (filtered.length > 150) {
        const notice = document.createElement("p");
        notice.className = "empty-state";
        notice.textContent =
            `Exibindo 150 de ${filtered.length} resultados. Refine sua pesquisa.`;

        elements.list.appendChild(notice);
    }
}

async function loadCatalog() {
    try {
        elements.status.textContent = "CARREGANDO";

        const response = await fetch(CATALOG_URL, {
            cache: "no-cache"
        });

        if (!response.ok) {
            throw new Error("Não foi possível acessar o catálogo.");
        }

        const data = await response.json();

        if (!data || !Array.isArray(data.links)) {
            throw new Error("Formato do catálogo inválido.");
        }

        sources = data.links.filter(item =>
            item && typeof item === "object"
        );

        elements.total.textContent = sources.length;
        elements.status.textContent = "ONLINE";

        createCategories();
        renderSources();

    } catch (error) {
        console.error("Erro ao carregar catálogo:", error);

        elements.status.textContent = "ERRO";
        elements.total.textContent = "—";
        elements.categories.textContent = "—";
        elements.count.textContent = "Falha no carregamento";

        elements.list.innerHTML = "";

        const message = document.createElement("div");
        message.className = "empty-state";
        message.textContent =
            "Não foi possível carregar o catálogo. Verifique sua conexão e tente novamente.";

        elements.list.appendChild(message);
    }
}

elements.search.addEventListener("input", renderSources);
elements.category.addEventListener("change", renderSources);
elements.type.addEventListener("change", renderSources);

loadCatalog();
