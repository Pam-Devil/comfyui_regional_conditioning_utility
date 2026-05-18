import { change_color, drawBrush, drawLine } from "./brush/brush.js";

import { brush } from "./brush/brush.js";

/** @type {HTMLElement} canvas */
export const canvas = document.getElementById("canvas");
export const ctx = canvas.getContext("2d");

export const maskCanvas = document.createElement("canvas");
export const mask_ctx = maskCanvas.getContext("2d");


let mouse_x = 0;
let mouse_y = 0;

let mouse_world_x = 0;
let mouse_world_y = 0;

let isSpacePressed = false;
let isControlPressed = false;
let isPanning = false;

let lastMouseX = 0;
let lastMouseY = 0;

export let isPrompted = false;
export let isDrawing = false;
export let lastDrawX = 0;
export let lastDrawY = 0;

const image = new Image();

let camera = {
    x: 0,
    y: 0,
    zoom: 1
}

image.src = "../images/I7.png";

image.onload = () => {

    // canvas fica do tamanho real da imagem
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    maskCanvas.width = image.width;
    maskCanvas.height = image.height;

    // desenha imagem
    render();

    console.log("image loaded");
};

function main() {
    if (isPrompted) {
        const color = window.prompt("Color name")
        console.log(color);
    }
    canvas.addEventListener("pointermove", (event) => {

        if (isDrawing) {
            drawLine(
                lastDrawX,
                lastDrawY,
                mouse_world_x,
                mouse_world_y
            )

            lastDrawX = mouse_world_x;
            lastDrawY = mouse_world_y;

            render();
        }

        const rect = canvas.getBoundingClientRect();

        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;

        mouse_x = event.clientX - rect.left;
        mouse_y = event.clientY - rect.top;

        if (isPanning) {
            const dx = event.clientX - lastMouseX;
            const dy = event.clientY - lastMouseY;

            camera.x -= dx / camera.zoom;
            camera.y -= dy / camera.zoom;

            lastMouseX = event.clientX;
            lastMouseY = event.clientY;

            render();

            return;
        }

        mouse_world_x = (mouse_x / camera.zoom) + camera.x
        mouse_world_y = (mouse_y / camera.zoom) + camera.y

        render();
    });

    canvas.addEventListener("wheel", (event) => {
        event.preventDefault();
        if (isControlPressed) {
            if (event.deltaY < 0) {
                brush.brush_size = Math.max(0, brush.brush_size + 1);
            } else {
                brush.brush_size = Math.max(0, brush.brush_size - 1);
            }
            render();
            return;
        }

        const zoom_factor = 1.1;

        const worldPosBeforeZoomX = mouse_world_x;
        const worldPosBeforeZoomY = mouse_world_y;

        if (event.deltaY < 0) {
            camera.zoom *= zoom_factor;
        } else {
            camera.zoom /= zoom_factor;
        }

        camera.x = worldPosBeforeZoomX - (mouse_x / camera.zoom);
        camera.y = worldPosBeforeZoomY - (mouse_y / camera.zoom);

        render();
    }, { passive: false });

    window.addEventListener("keydown", (event) => {
        console.log(event.code);
        if (event.code === "Space") {
            event.preventDefault();
            isSpacePressed = true;
        }
        if (event.code === "ControlLeft") {
            event.preventDefault();
            isControlPressed = true;
        }

        if (event.code === "Enter") {
            event.preventDefault();
            isPrompted = true;

            function get_color(){
                const color = change_color(window.prompt("Color name"))
                if (!color) {
                    alert("Usa uma cor valida, porra");
                    get_color();
                }
            }
            get_color();
        }

        if(event.code === "KeyZ" && isControlPressed){
            ctx.restore();
        }
    });

    window.addEventListener("keyup", (event) => {
        console.log(event.code);
        if (event.code == "Space") {
            isSpacePressed = false;
            isPanning = false;
        }
        if (event.code == "ControlLeft") {
            isControlPressed = false;
        }

        if (event.code === "Enter") {
            isPrompted = false;
        }
    });

    canvas.addEventListener("pointerdown", (event) => {
        if (isSpacePressed) {
            isPanning = true;

            lastMouseX = event.clientX;
            lastMouseY = event.clientY;

            return;
        }
        isDrawing = true;
        ctx.save();

        lastDrawX = mouse_world_x;
        lastDrawY = mouse_world_y;

        drawBrush(mouse_world_x, mouse_world_y);
    });

    canvas.addEventListener("pointerup", (event) => {
        isPanning = false;
        isDrawing = false;
    });
}
main();





function render() {
    /**
     * Aqui temos a matriz de projeção de world_space para screen_space
     * | 1 0 0 |
     * | 0 1 0 | = I
     * | 0 0 1 |
     * que é a propria identidade
     * ou seja, nesse ponto temos: 
     * camera em (0,0) do world,
     * zoom = 1
     * estamos projetando na viewport 
     * (0-image.width, 0-image.height) 
     */
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    /**
     * Aqui temos a matriz de projeção de world_space para screen_space
     * através da camera.
     * | cz 0 -cx*cz  |
     * | 0  cz -cy*cz | 
     * | 0  0    1    |
     * ou seja, nesse ponto temos: 
     * camera em (cx,cy) que corresponde a um vetor
     * de translação (-cx,-cy) do world,
     * onde cx,cy é a translação da camera
     * zoom = cz
     * então temos por fim: 
     * screen = (world - camera) * zoom
     * estamos projetando na viewport a range de
     * (cx-> cx+image.width/zoom), cy->cy+image.height/zoom) 
     */
    ctx.setTransform(
        camera.zoom,
        0,
        0,
        camera.zoom,
        -camera.x * camera.zoom,
        -camera.y * camera.zoom
    );
    /* A imagem começa no (0,0) do world
    o maskCanvas também. tal como a camera.
    a imagem também define o width e height do world. */
    ctx.drawImage(image, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(maskCanvas, 0, 0);
    ctx.imageSmoothingEnabled = true;

    if (!isPanning) {
        ctx.beginPath();
        ctx.arc(
            mouse_world_x,
            mouse_world_y,
            brush.brush_size,
            0,
            Math.PI * 2);

        ctx.strokeStyle = "red";
        ctx.lineWidth = 2 / camera.zoom;


        ctx.stroke();
    }
    //Voltamos para screen_space por segurança e para limpar o contexto
    ctx.setTransform(1, 0, 0, 1, 0, 0);
}