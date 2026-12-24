"use strict";

// Luces del árbol
const lights = document.getElementById("lights");
const colors = [
    "#ff3344", "#ffdb43", "#39aaff",
    "#45ff86", "#d65cff", "#ffffff"
];

const positions = [
    [50, 18],
    [43, 29], [57, 31],
    [36, 41], [48, 44], [64, 43],
    [30, 54], [42, 56], [56, 55], [70, 55],
    [24, 67], [37, 69], [51, 67], [64, 70], [77, 68],
    [17, 81], [29, 83], [43, 80], [57, 83],
    [71, 80], [84, 83]
];

positions.forEach(([x, y], index) => {
    const light = document.createElement("span");
    light.className = "light";
    light.style.left = `${x}%`;
    light.style.top = `${y}%`;
    light.style.setProperty("--light", colors[index % colors.length]);
    light.style.animationDelay = `${index * 0.17}s`;
    lights.appendChild(light);
});

// Nieve animada
const canvas = document.getElementById("snow");
const ctx = canvas.getContext("2d");
const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
);

let width, height, flakes = [];
let animationId;

function resizeSnow() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;

    const count = Math.min(160, Math.floor(width / 9));

    flakes = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() * 2.5 + 0.5,
        speed: Math.random() * 0.8 + 0.3,
        drift: Math.random() * 0.6 - 0.3,
        opacity: Math.random() * 0.6 + 0.3
    }));
}

function drawSnow() {
    ctx.clearRect(0, 0, width, height);

    flakes.forEach(flake => {
        ctx.beginPath();
        ctx.fillStyle = `rgba(255,255,255,${flake.opacity})`;
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        ctx.fill();

        flake.y += flake.speed;
        flake.x += flake.drift;

        if (flake.y > height) {
            flake.y = -5;
            flake.x = Math.random() * width;
        }

        if (flake.x > width) flake.x = 0;
        if (flake.x < 0) flake.x = width;
    });

    animationId = requestAnimationFrame(drawSnow);
}

function startSnow() {
    cancelAnimationFrame(animationId);
    resizeSnow();

    if (!reducedMotion.matches && !document.hidden) {
        drawSnow();
    }
}

window.addEventListener("resize", startSnow);
document.addEventListener("visibilitychange", startSnow);
reducedMotion.addEventListener("change", startSnow);
startSnow();

// Regalos y mensajes

// ===== REGALOS Y MENSAJES CON SUPABASE =====

const SUPABASE_URL = "https://dadjhlwhbhtvxawvkcch.supabase.co";
const SUPABASE_KEY = "sb_publishable_KRsnflVkQEchNttdD_IjRw_04nV4bjc";

const supabase = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

const giftDialog = document.getElementById("giftDialog");
const messageDialog = document.getElementById("messageDialog");
const giftForm = document.getElementById("giftForm");
const garden = document.getElementById("giftGarden");

const giftColors = {
    red: "#c52b43",
    gold: "#dca52e",
    green: "#25804b",
    purple: "#8748b5",
    blue: "#2878c5"
};

const welcomeGift = {
    sender: "Elvin Villatoro",
    message: "¡Feliz Navidad! Que esta noche esté llena de paz, alegría y momentos inolvidables.",
    color: "red"
};

let gifts = [];

async function loadGifts() {
    try {
        const response = await fetch(
            `${SUPABASE_URL}/rest/v1/regalos?select=id,nombre,mensaje,color&order=created_at.asc`,
            {
                headers: {
                    "apikey": SUPABASE_KEY,
                    "Authorization": `Bearer ${SUPABASE_KEY}`
                }
            }
        );

        if (!response.ok) {
            throw new Error("No se pudieron cargar los regalos.");
        }

        const data = await response.json();

        gifts = data.map(item => ({
            id: item.id,
            sender: item.nombre,
            message: item.mensaje,
            color: item.color
        }));

        renderGifts();

    } catch (error) {
        console.error("Error cargando regalos:", error);
        alert("No se pudieron cargar los regalos. Intenta actualizar la página.");
    }
}

async function showMessage(gift) {
    document.getElementById("giftMessage").textContent = gift.message;
    document.getElementById("giftSender").textContent =
        `Con cariño, ${gift.sender}`;

    messageDialog.showModal();
}

function renderGifts() {
    garden.replaceChildren();

    [welcomeGift, ...gifts].forEach(gift => {
        const button = document.createElement("button");

        button.className = "gift";
        button.type = "button";

        button.style.setProperty(
            "--gift", giftColors[gift.color] || giftColors.red
        );

        button.setAttribute(
            "aria-label", `Abrir regalo de ${gift.sender}`
        );

        button.title = `Regalo de ${gift.sender}`;

        button.addEventListener("click", () => showMessage(gift));

        garden.appendChild(button);
    });
}

document.getElementById("addGift").addEventListener("click", () => {
    giftDialog.showModal();
});

document.getElementById("cancelGift").addEventListener("click", () => {
    giftDialog.close();
});

giftForm.addEventListener("submit", async event => {
    event.preventDefault();

    const sender = document.getElementById("sender").value.trim();
    const message = document.getElementById("message").value.trim();
    const color = document.getElementById("giftColor").value;

    if (!sender || !message) return;

    try {
        const response = await fetch(
            `${SUPABASE_URL}/rest/v1/regalos`,
            {
                method: "POST",
                headers: {
                    "apikey": SUPABASE_KEY,
                    "Authorization": `Bearer ${SUPABASE_KEY}`,
                    "Content-Type": "application/json",
                    "Prefer": "return=minimal"
                },
                body: JSON.stringify({
                    nombre: sender,
                    mensaje: message,
                    color: color
                })
            }
        );

        if (!response.ok) {
            throw new Error(await response.text());
        }

        giftForm.reset();
        giftDialog.close();

        await loadGifts();

        alert("¡Tu regalo navideño se publicó correctamente! 🎄");

    } catch (error) {
        console.error("Error publicando regalo:", error);
        alert("No se pudo publicar el regalo. Intenta nuevamente.");
    }
});

document.getElementById("closeMessage").addEventListener("click", () => {
    messageDialog.close();
});

// Cargar regalos compartidos desde Supabase
// ===== ACTUALIZACIONES EN TIEMPO REAL =====

supabase
    .channel("regalos-en-vivo")
    .on(
        "postgres_changes",
        {
            event: "INSERT",
            schema: "public",
            table: "regalos"
        },
        (payload) => {

            const item = payload.new;

            // Evitar regalos duplicados
            if (gifts.some(gift => gift.id === item.id)) {
                return;
            }

            gifts.push({
                id: item.id,
                sender: item.nombre,
                message: item.mensaje,
                color: item.color
            });

            renderGifts();

            console.log("¡Nuevo regalo recibido! 🎁");
        }
    )
    .subscribe((status) => {
        console.log("Estado de Realtime:", status);
    });

// Cargar regalos existentes
loadGifts();

// Música ambiental opcional
const music = document.getElementById("music");
const musicButton = document.getElementById("musicButton");

// Intentar reproducir automáticamente al entrar
async function startMusic() {
    try {
        await music.play();
        musicButton.textContent = "♫ Pausar música";
        musicButton.classList.add("playing");
    } catch (error) {
        // El navegador bloqueó la reproducción automática
        musicButton.textContent = "♫ Activar música";
        musicButton.classList.remove("playing");
    }
}

// Control para activar o pausar la música
musicButton.addEventListener("click", async () => {
    if (music.paused) {
        try {
            await music.play();
            musicButton.textContent = "♫ Pausar música";
            musicButton.classList.add("playing");
        } catch (error) {
            musicButton.textContent = "No se pudo reproducir";
        }
    } else {
        music.pause();
        musicButton.textContent = "♫ Activar música";
        musicButton.classList.remove("playing");
    }
});

// Intentar al cargar la página
window.addEventListener("load", startMusic);

// ===== PAISAJE NAVIDEÑO CINEMATOGRÁFICO =====

const svgNS = "http://www.w3.org/2000/svg";

function random(min, max) {
    return Math.random() * (max - min) + min;
}

// ===== LUNA TEXTURIZADA =====

document.querySelector(".moon").innerHTML = `
<svg viewBox="0 0 200 200"
     xmlns="${svgNS}">

    <defs>

        <radialGradient id="moonColor"
            cx="35%" cy="30%" r="80%">

            <stop offset="0%" stop-color="#ffe1b0"/>
            <stop offset="32%" stop-color="#f7a16e"/>
            <stop offset="62%" stop-color="#c96956"/>
            <stop offset="85%" stop-color="#7885ac"/>
            <stop offset="100%" stop-color="#354c79"/>

        </radialGradient>

        <filter id="moonTexture">

            <feTurbulence
                type="fractalNoise"
                baseFrequency=".075"
                numOctaves="5"
                seed="12"/>

            <feColorMatrix type="saturate" values="0"/>

            <feBlend
                in="SourceGraphic"
                mode="multiply"/>

        </filter>

        <clipPath id="moonClip">
            <circle cx="100" cy="100" r="92"/>
        </clipPath>

        <filter id="moonHalo">
            <feGaussianBlur stdDeviation="10"/>
        </filter>

    </defs>

    <circle cx="100" cy="100" r="91"
        fill="#ffab78"
        opacity=".3"
        filter="url(#moonHalo)"/>

    <circle cx="100" cy="100" r="92"
        fill="url(#moonColor)"/>

    <g clip-path="url(#moonClip)">

        <circle cx="100" cy="100" r="92"
            fill="#bfa18c"
            filter="url(#moonTexture)"
            opacity=".35"/>

        <ellipse cx="65" cy="65"
            rx="27" ry="18"
            fill="#875d55" opacity=".24"/>

        <ellipse cx="126" cy="91"
            rx="32" ry="24"
            fill="#654d60" opacity=".22"/>

        <ellipse cx="90" cy="142"
            rx="23" ry="14"
            fill="#77718d" opacity=".3"/>

    </g>

</svg>
`;

// ===== BOSQUE DE ABETOS =====

const forest = document.querySelector(".forest");

let forestSVG = `
<svg viewBox="0 0 1200 500"
     preserveAspectRatio="xMidYMax slice"
     xmlns="${svgNS}">

    <defs>

        <linearGradient id="snowGround"
            x1="0" y1="0" x2="0" y2="1">

            <stop offset="0%" stop-color="#d4e5f2"/>
            <stop offset="100%" stop-color="#7896af"/>

        </linearGradient>

    </defs>

    <!-- Montañas lejanas -->

    <path d="
        M0 270
        L100 175
        L180 240
        L290 135
        L420 250
        L550 155
        L690 245
        L830 140
        L980 250
        L1100 165
        L1200 230
        L1200 500
        L0 500 Z"
        fill="#29445e"
        opacity=".65"/>
`;

// Generador de pinos naturales

function pine(x, base, h, color, snow) {

    let result = `
        <g transform="translate(${x} ${base})">

        <rect x="-2" y="${-h * .15}"
            width="4" height="${h * .15}"
            fill="#423d39"/>
    `;

    for (let i = 0; i < 13; i++) {

        const y = -h + i * h * .065;
        const w = h * (.035 + i * .018);

        const left = w * random(.85, 1.12);
        const right = w * random(.85, 1.12);

        result += `
            <path d="
                M0 ${y - h * .09}
                Q${-left * .3} ${y}
                ${-left} ${y + h * .09}
                L${-left * .65} ${y + h * .075}
                L${-left * .85} ${y + h * .11}
                Q0 ${y + h * .13}
                ${right} ${y + h * .09}
                L${right * .65} ${y + h * .065}
                Q${right * .25} ${y}
                0 ${y - h * .09} Z"
                fill="${color}"/>
        `;

        if (Math.random() > .3) {

            result += `
                <path d="
                    M0 ${y - h * .07}
                    Q${-left * .3} ${y}
                    ${-left * .75} ${y + h * .065}
                    Q${-left * .2} ${y + h * .025}
                    0 ${y - h * .025}
                    Q${right * .3} ${y + h * .035}
                    ${right * .7} ${y + h * .055}
                    Q${right * .2} ${y - h * .01}
                    0 ${y - h * .07} Z"
                    fill="${snow}"
                    opacity=".8"/>
            `;
        }
    }

    return result + "</g>";
}

// Bosque en tres niveles de profundidad

const forestLayers = [

    {
        count: 85,
        base: 325,
        min: 65,
        max: 115,
        color: "#243f55",
        snow: "#64839c"
    },

    {
        count: 65,
        base: 385,
        min: 95,
        max: 170,
        color: "#173a45",
        snow: "#8da9bd"
    },

    {
        count: 40,
        base: 450,
        min: 115,
        max: 210,
        color: "#102d35",
        snow: "#adc6d8"
    }

];

forestLayers.forEach(layer => {

    for (let i = 0; i < layer.count; i++) {

        const x = i * (1200 / layer.count)
            + random(-10, 10);

        const h = random(layer.min, layer.max);

        const base = layer.base + random(-12, 12);

        forestSVG += pine(
            x,
            base,
            h,
            layer.color,
            layer.snow
        );
    }
});

forestSVG += `
    <path d="
        M0 438
        Q150 407 300 440
        Q450 463 600 430
        Q800 405 1000 437
        Q1100 455 1200 425
        L1200 500
        L0 500 Z"
        fill="url(#snowGround)"/>

</svg>`;

forest.innerHTML = forestSVG;

// ===== ABETO NAVIDEÑO PRINCIPAL =====

const tree = document.querySelector(".tree");

let treeSVG = `
<svg viewBox="0 0 400 520"
     preserveAspectRatio="xMidYMax meet"
     xmlns="${svgNS}">

    <defs>

        <linearGradient id="firGreen"
            x1="0" y1="0" x2="1" y2=".7">

            <stop offset="0%" stop-color="#315e4c"/>
            <stop offset="45%" stop-color="#174632"/>
            <stop offset="100%" stop-color="#09251e"/>

        </linearGradient>

        <linearGradient id="firSnow"
            x1="0" y1="0" x2="0" y2="1">

            <stop offset="0%" stop-color="#e6f1f8"/>
            <stop offset="100%" stop-color="#829eaf"/>

        </linearGradient>

        <filter id="glowLight"
            x="-100%" y="-100%"
            width="300%" height="300%">

            <feGaussianBlur stdDeviation="3"
                result="blur"/>

            <feMerge>
                <feMergeNode in="blur"/>
                <feMergeNode in="SourceGraphic"/>
            </feMerge>

        </filter>

    </defs>

    <!-- Tronco -->

    <path d="M186 405 L214 405
        L220 505 L180 505 Z"
        fill="#594135"/>
`;

// Ramas irregulares del abeto

for (let i = 0; i < 18; i++) {

    const y = 43 + i * 23;
    const width = 12 + i * 9.5;

    const left = width * random(.94, 1.06);
    const right = width * random(.94, 1.06);

    treeSVG += `
        <path d="
            M200 ${y - 25}

            Q${200 - left * .35} ${y + 8}
            ${200 - left} ${y + 35}

            L${200 - left * .75} ${y + 29}
            L${200 - left * .9} ${y + 42}

            Q${200 - left * .4} ${y + 43}
            200 ${y + 35}

            Q${200 + right * .45} ${y + 48}
            ${200 + right} ${y + 37}

            L${200 + right * .72} ${y + 27}

            Q${200 + right * .35} ${y + 5}
            200 ${y - 25} Z"

            fill="url(#firGreen)"/>
    `;

    // Ramas cubiertas de nieve

    treeSVG += `
        <path d="
            M200 ${y - 16}

            Q${200 - left * .3} ${y + 10}
            ${200 - left * .87} ${y + 30}

            Q${200 - left * .45} ${y + 19}
            200 ${y + 2}

            Q${200 + right * .4} ${y + 22}
            ${200 + right * .8} ${y + 29}

            Q${200 + right * .3} ${y + 6}
            200 ${y - 16} Z"

            fill="url(#firSnow)"
            opacity=".82"/>
    `;

    // Detalles de agujas y follaje

    for (let j = 0; j < 14; j++) {

        const px = random(
            200 - left * .85,
            200 + right * .85
        );

        const py = y + random(20, 36);

        treeSVG += `
            <path d="M${px} ${py}
                l-4 7 l8 -4"
                fill="#245b40"
                opacity=".8"/>
        `;
    }
}

// Luces navideñas

const bulbColors = [
    "#ff4040",
    "#ffd66b",
    "#4baaff",
    "#40ef9b",
    "#e869ff",
    "#fff1d2"
];

for (let i = 0; i < 85; i++) {

    const y = random(80, 455);
    const spread = (y - 35) * .36;

    const x = random(
        200 - spread,
        200 + spread
    );

    const color = bulbColors[
        i % bulbColors.length
    ];

    treeSVG += `
        <circle cx="${x}" cy="${y}"
            r="${random(2, 4)}"
            fill="${color}"
            filter="url(#glowLight)"
            class="fir-bulb"
            style="animation-delay:${random(0, 3)}s"/>
    `;
}

// Estrella superior

treeSVG += `
    <path d="
        M200 5
        L206 21
        L223 22
        L210 33
        L214 50
        L200 40
        L186 50
        L190 33
        L177 22
        L194 21 Z"

        fill="#ffe5a0"
        stroke="#fff5d6"
        stroke-width="1.5"
        filter="url(#glowLight)"/>

</svg>`;

tree.innerHTML = treeSVG;
