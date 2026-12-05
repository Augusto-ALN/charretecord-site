const REPO = "Augusto-ALN/charretecord-releases";
const PATTERNS = {
    setup: /^Charretecord-Setup-[\d.]+\.exe$/,
    portatil: /^Charretecord-Portatil-[\d.]+\.zip$/,
    AppImage: /^Charretecord-Linux-[\d.]+\.AppImage$/,
    deb: /^Charretecord-Linux-[\d.]+\.deb$/,
    pacman: /^Charretecord-Linux-[\d.]+\.pacman$/,
    apk: /^Charretecord-Android-[\d.]+\.apk$/
};
const LABELS = {
    setup: "Instalador .exe",
    portatil: ".zip, sem instalar",
    AppImage: "qualquer distro, sem instalar",
    deb: "Ubuntu, Debian, Mint, Pop!_OS",
    pacman: "Arch, EndeavourOS, Manjaro",
    apk: "Android 8 ou mais novo"
};
const downloadUrls = {};

const $$ = sel => document.querySelectorAll(sel);
const mb = bytes => `${Math.round(bytes / 1048576)} MB`;
const isWindows = /Windows/i.test(navigator.userAgent) && !/Windows Phone/i.test(navigator.userAgent);
const isAndroid = /Android/i.test(navigator.userAgent);
const isLinux = /Linux|X11/i.test(navigator.userAgent) && !isAndroid;

let toastTimer;
function toast(text) {
    const el = document.querySelector(".toast");
    el.textContent = text;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 4500);
}

// latest.json is refreshed on the server from the GitHub API, which spares visitors its rate limit.
// O ?t= muda a cada 5 minutos: o CDN segura o arquivo por mais tempo que o max-age
async function latestRelease() {
    for (const url of [`latest.json?t=${Math.floor(Date.now() / 300000)}`, `https://api.github.com/repos/${REPO}/releases/latest`]) {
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
        if (kind !== "setup" && kind !== "portatil") downloadUrls[kind] = asset.browser_download_url;
        $$(`[data-info="${kind}"]`).forEach(el => el.textContent = `${LABELS[kind]} · ${mb(asset.size)}`);
    }
}

// somente maiores de 18: antes do primeiro download da visita, a pessoa confirma a idade
const dialogIdade = document.querySelector("#aviso-idade");
const checkIdade = document.querySelector("#idade-ok");
const continuarIdade = document.querySelector("#idade-continuar");
const maior = () => sessionStorage.getItem("maior18") === "1";
let depoisDaIdade = null;
function confirmarIdade(then) {
    if (maior()) return then();
    depoisDaIdade = then;
    checkIdade.checked = false;
    continuarIdade.disabled = true;
    dialogIdade.showModal();
}
checkIdade.addEventListener("change", () => continuarIdade.disabled = !checkIdade.checked);
// ainda dentro do clique, para o navegador tratar o download como pedido pela pessoa
continuarIdade.addEventListener("click", e => {
    e.preventDefault();
    if (!checkIdade.checked) return;
    const then = depoisDaIdade;
    depoisDaIdade = null;
    sessionStorage.setItem("maior18", "1");
    dialogIdade.close();
    then?.();
});

$$("[data-baixar]").forEach(a => a.addEventListener("click", e => {
    if (!maior()) {
        e.preventDefault();
        return confirmarIdade(() => a.click());
    }
    if (isLinux) toast("Esse é o de Windows. A versão Linux fica mais abaixo, em Linux.");
    else if (isAndroid) toast("Esse é o de Windows. A versão do celular fica mais abaixo, em Android.");
    else if (!isWindows) toast("O Charretecord é para Windows 10 e 11, Linux e Android.");
    else if (a.href.includes("/releases/download/")) toast("O download começou. Se aparecer a tela azul do Windows, clique em Mais informações → Executar assim mesmo.");
}));

// no Linux e no celular, o botão de destaque é o deles
if (isLinux || isAndroid) {
    $$("[data-baixar=setup]").forEach(a => a.classList.replace("btn-primary", "btn-ghost"));
    $$(isLinux ? "[data-linux-cta]" : "[data-android-cta]").forEach(a => a.classList.replace("btn-ghost", "btn-primary"));
}

// Linux e Android: o aviso das diferenças aparece antes de cada download
let pedido = null;
function avisoAntes(dialog, kind) {
    pedido = kind;
    dialog.returnValue = "";
    dialog.showModal();
}
for (const dialog of $$("#aviso-linux, #aviso-android")) dialog.addEventListener("close", () => {
    if (dialog.returnValue !== "baixar" || !pedido) return;
    const url = downloadUrls[pedido];
    if (url) {
        location.href = url;
        toast(pedido === "apk" ? "O download começou. Abra o arquivo baixado para instalar." : "O download começou.");
    } else open(`https://github.com/${REPO}/releases/latest`, "_blank", "noopener");
    pedido = null;
});
$$("[data-linux]").forEach(btn => btn.addEventListener("click", () => confirmarIdade(() => avisoAntes(document.querySelector("#aviso-linux"), btn.dataset.linux))));
$$("[data-android]").forEach(btn => btn.addEventListener("click", () => confirmarIdade(() => {
    if (!isAndroid) toast("Baixe pelo navegador do celular para instalar direto nele.");
    avisoAntes(document.querySelector("#aviso-android"), "apk");
})));

$$("[data-copiar]").forEach(btn => btn.addEventListener("click", () => confirmarIdade(async () => {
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
})));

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

// vídeos: troca o trecho mostrado (só o escolhido é baixado)
const clipe = document.getElementById("clipe"), legenda = document.getElementById("clipe-legenda");
$$(".clipes-lista button").forEach(b => b.addEventListener("click", () => {
    $$(".clipes-lista button").forEach(x => x.setAttribute("aria-selected", String(x === b)));
    clipe.src = `assets/clipes/${b.dataset.clipe}.webp`;
    clipe.alt = "Vídeo: " + b.lastChild.textContent.trim();
    legenda.innerHTML = b.dataset.legenda;
}));

setupDownloads();
