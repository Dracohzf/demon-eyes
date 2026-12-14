
const CATALOG_URL =
    "https://raw.githubusercontent.com/Dracohzf/osint-brazuca/main/data/sources.json";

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
            sources.map(item => item.categoria).filter(Boolean)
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
    title.textContent = source.nome || "Fonte sem nome";

    const description = document.createElement("p");
    description.textContent =
        source.descricao || "Sem descrição disponível.";

    const details = document.createElement("p");
    details.style.marginTop = "10px";
    details.textContent =
        `Abrangência: ${source.tipo_fonte || "Não informada"}`;

    card.append(category, title, description, details);

    const links = Array.isArray(source.links) ? source.links : [];

    links.forEach(item => {
        if (!item || !validURL(item.url)) return;

        const link = document.createElement("a");
        link.className = "source-link";
        link.href = item.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";

        const label = item.label || "Acessar fonte";
        const state = item.uf ? ` (${item.uf})` : "";

        link.textContent = `${label}${state} ↗`;

        card.appendChild(link);
    });

    return card;
}

function renderSources() {
    const term = normalize(elements.search.value);
    const category = elements.category.value;
    const type = normalize(elements.type.value);

    const filtered = sources.filter(source => {
        const linksText = (source.links || [])
            .map(link => `${link.label || ""} ${link.url || ""} ${link.uf || ""}`)
            .join(" ");

        const searchable = normalize([
            source.nome,
            source.categoria,
            source.descricao,
            source.tipo_fonte,
            linksText
        ].join(" "));

        const matchesSearch = searchable.includes(term);
        const matchesCategory =
            !category || source.categoria === category;
        const matchesType =
            !type || normalize(source.tipo_fonte) === type;

        return matchesSearch && matchesCategory && matchesType;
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

        if (!data || !Array.isArray(data.sources)) {
            throw new Error("Formato do catálogo inválido.");
        }

        sources = data.sources.filter(item =>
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

        elements.list.replaceChildren();

        const message = document.createElement("div");
        message.className = "empty-state";
        message.textContent =
            "Não foi possível carregar o catálogo. Tente novamente mais tarde.";

        elements.list.appendChild(message);
    }
}

elements.search.addEventListener("input", renderSources);
elements.category.addEventListener("change", renderSources);
elements.type.addEventListener("change", renderSources);

loadCatalog();
