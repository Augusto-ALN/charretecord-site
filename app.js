const REPO = "Augusto-ALN/charretecord-releases";
const PATTERNS = {
    setup: /^Charretecord-Setup-[\d.]+\.exe$/,
    portatil: /^Charretecord-Portatil-[\d.]+\.zip$/,
    AppImage: /^Charretecord-Linux-[\d.]+\.AppImage$/,
    deb: /^Charretecord-Linux-[\d.]+\.deb$/,
    pacman: /^Charretecord-Linux-[\d.]+\.pacman$/
};
const LABELS = {
    setup: "Instalador .exe",
    portatil: ".zip, sem instalar",
    AppImage: "qualquer distro, sem instalar",
    deb: "Ubuntu, Debian, Mint, Pop!_OS",
    pacman: "Arch, EndeavourOS, Manjaro"
};
const linuxUrls = {};

const $$ = sel => document.querySelectorAll(sel);
const mb = bytes => `${Math.round(bytes / 1048576)} MB`;
const isWindows = /Windows/i.test(navigator.userAgent) && !/Windows Phone/i.test(navigator.userAgent);
const isLinux = /Linux|X11/i.test(navigator.userAgent) && !/Android/i.test(navigator.userAgent);

let toastTimer;
function toast(text) {
    const el = document.querySelector(".toast");
    el.textContent = text;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 4500);
}

// latest.json is refreshed on the server from the GitHub API, which spares visitors its rate limit
async function latestRelease() {
    for (const url of ["latest.json", `https://api.github.com/repos/${REPO}/releases/latest`]) {
        try {
            const res = await fetch(url, { cache: "no-cache" });
            if (res.ok) return await res.json();
        } catch { }
    }
    return null;
}

async function setupDownloads() {
    const rel = await latestRelease();
    if (!rel?.assets) return;

    const version = rel.tag_name.replace(/^v/, "");
    $$("[data-versao]").forEach(el => el.textContent = `Versão ${version}`);

    for (const [kind, re] of Object.entries(PATTERNS)) {
        const asset = rel.assets.find(a => re.test(a.name));
        if (!asset) continue;
        $$(`[data-baixar="${kind}"]`).forEach(a => a.href = asset.browser_download_url);
        if (kind !== "setup" && kind !== "portatil") linuxUrls[kind] = asset.browser_download_url;
        $$(`[data-info="${kind}"]`).forEach(el => el.textContent = `${LABELS[kind]} · ${mb(asset.size)}`);
    }
}

$$("[data-baixar]").forEach(a => a.addEventListener("click", () => {
    if (isLinux) toast("Esse é o de Windows. A versão Linux fica mais abaixo, em Linux.");
    else if (!isWindows) toast("O Charretecord é para Windows 10 e 11 e Linux. Baixe pelo PC.");
    else if (a.href.includes("/releases/download/")) toast("O download começou. Se aparecer a tela azul do Windows, clique em Mais informações → Executar assim mesmo.");
}));

// no Linux, o botão de destaque é o do Linux
if (isLinux) {
    $$("[data-baixar=setup]").forEach(a => a.classList.replace("btn-primary", "btn-ghost"));
    $$("[data-linux-cta]").forEach(a => a.classList.replace("btn-ghost", "btn-primary"));
}

// Linux: o aviso das diferenças aparece antes de cada download
const aviso = document.querySelector("#aviso-linux");
let pedido = null;
$$("[data-linux]").forEach(btn => btn.addEventListener("click", () => {
    pedido = btn.dataset.linux;
    aviso.returnValue = "";
    aviso.showModal();
}));
aviso.addEventListener("close", () => {
    if (aviso.returnValue !== "baixar" || !pedido) return;
    const url = linuxUrls[pedido];
    if (url) {
        location.href = url;
        toast("O download começou.");
    } else open(`https://github.com/${REPO}/releases/latest`, "_blank", "noopener");
    pedido = null;
});

$$("[data-copiar]").forEach(btn => btn.addEventListener("click", async () => {
    const text = document.querySelector(btn.dataset.copiar).textContent.trim();
    try {
        await navigator.clipboard.writeText(text);
    } catch {
        const range = document.createRange();
        range.selectNodeContents(document.querySelector(btn.dataset.copiar));
        getSelection().removeAllRanges();
        getSelection().addRange(range);
        document.execCommand("copy");
    }
    btn.textContent = "Copiado!";
    btn.classList.add("ok");
    setTimeout(() => { btn.textContent = "Copiar"; btn.classList.remove("ok"); }, 2000);
}));

const nav = document.querySelector(".nav");
addEventListener("scroll", () => nav.classList.toggle("scrolled", scrollY > 8), { passive: true });

const io = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) {
        e.target.classList.add("in");
        io.unobserve(e.target);
    }
}, { threshold: .12 });
$$(".sec-head, .card, .steps li, .cc-media, .cc-text, .faq details, .final-in").forEach(el => {
    el.classList.add("reveal");
    io.observe(el);
});

setupDownloads();
