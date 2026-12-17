
import { useEffect, useRef } from 'react';
import './CursorGrid.css';

const VERTEX_SHADER = `#version 300 es
in vec2 position;
out vec2 vUv;

void main() {
    vUv = position * 0.5 + 0.5;
    gl_Position = vec4(position, 0.0, 1.0);
}`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform vec2 uResolution;
uniform vec2 uPointer;
uniform float uRadius;
uniform float uGridOpacity;
uniform float uFillOpacity;
uniform vec3 uColor;
uniform vec3 uGridColor;

void main() {
    vec2 uv = vUv;

    vec2 pointer = uPointer / uResolution;

    float aspect = uResolution.x / uResolution.y;

    vec2 delta = uv - pointer;
    delta.x *= aspect;

    float distanceFromPointer = length(delta);

    float glow = 1.0 - smoothstep(
        0.0,
        uRadius / uResolution.y,
        distanceFromPointer
    );

    float gridSize = 0.035;

    vec2 gridPosition = uv / gridSize;

    vec2 grid = abs(
        fract(gridPosition - 0.5) - 0.5
    ) / fwidth(gridPosition);

    float line = 1.0 - min(min(grid.x, grid.y), 1.0);

    float alpha = line * (
        uGridOpacity + glow * 0.65
    );

    vec3 finalColor = mix(
        uGridColor,
        uColor,
        glow
    );

    float fill = glow * uFillOpacity;

    finalColor = mix(finalColor, uColor, fill);

    fragColor = vec4(finalColor, alpha + fill);
}`;

function createShader(gl, type, source) {
    const shader = gl.createShader(type);

    gl.shaderSource(shader, source);
    gl.compileShader(shader);

    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error(gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
    }

    return shader;
}

function createProgram(gl, vertexShader, fragmentShader) {
    const program = gl.createProgram();

    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);

    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.error(gl.getProgramInfoLog(program));
        gl.deleteProgram(program);
        return null;
    }

    return program;
}

function hexToRgb(hex) {
    const value = hex.replace('#', '');

    return [
        parseInt(value.substring(0, 2), 16) / 255,
        parseInt(value.substring(2, 4), 16) / 255,
        parseInt(value.substring(4, 6), 16) / 255
    ];
}

export default function CursorGrid({
    children,
    color = '#FF7518',
    gridColor = '#292638',
    radius = 140,
    gridOpacity = 0.12,
    fillOpacity = 0.06,
    className = '',
    style = {}
}) {
    const containerRef = useRef(null);
    const canvasRef = useRef(null);
    const pointerRef = useRef({ x: -1000, y: -1000 });

    useEffect(() => {
        const container = containerRef.current;
        const canvas = canvasRef.current;

        if (!container || !canvas) return;

        const gl = canvas.getContext('webgl2', {
            alpha: true,
            antialias: true
        });

        if (!gl) {
            console.error('WebGL2 is not supported.');
            return;
        }

        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

        const vertexShader = createShader(
            gl,
            gl.VERTEX_SHADER,
            VERTEX_SHADER
        );

        const fragmentShader = createShader(
            gl,
            gl.FRAGMENT_SHADER,
            FRAGMENT_SHADER
        );

        if (!vertexShader || !fragmentShader) return;

        const program = createProgram(
            gl,
            vertexShader,
            fragmentShader
        );

        if (!program) return;

        const vertices = new Float32Array([
            -1, -1,
            1, -1,
            -1, 1,
            -1, 1,
            1, -1,
            1, 1
        ]);

        const buffer = gl.createBuffer();

        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

        gl.useProgram(program);

        const positionLocation = gl.getAttribLocation(
            program,
            'position'
        );

        gl.enableVertexAttribArray(positionLocation);
        gl.vertexAttribPointer(
            positionLocation,
            2,
            gl.FLOAT,
            false,
            0,
            0
        );

        const resolutionLocation = gl.getUniformLocation(program, 'uResolution');
        const pointerLocation = gl.getUniformLocation(program, 'uPointer');
        const radiusLocation = gl.getUniformLocation(program, 'uRadius');
        const gridOpacityLocation = gl.getUniformLocation(program, 'uGridOpacity');
        const fillOpacityLocation = gl.getUniformLocation(program, 'uFillOpacity');
        const colorLocation = gl.getUniformLocation(program, 'uColor');
        const gridColorLocation = gl.getUniformLocation(program, 'uGridColor');

        const rgb = hexToRgb(color);
        const gridRgb = hexToRgb(gridColor);

        const resize = () => {
            const rect = container.getBoundingClientRect();
            const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

            canvas.width = Math.max(1, Math.round(rect.width * pixelRatio));
            canvas.height = Math.max(1, Math.round(rect.height * pixelRatio));

            gl.viewport(0, 0, canvas.width, canvas.height);
        };

        const handlePointerMove = (event) => {
            const rect = canvas.getBoundingClientRect();

            pointerRef.current = {
                x: (event.clientX - rect.left) * (canvas.width / rect.width),
                y: (rect.bottom - event.clientY) * (canvas.height / rect.height)
            };
        };

        const handlePointerLeave = () => {
            pointerRef.current = { x: -1000, y: -1000 };
        };

        let animationFrame;

        const render = () => {
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT);

            gl.useProgram(program);

            gl.uniform2f(
                resolutionLocation,
                canvas.width,
                canvas.height
            );

            gl.uniform2f(
                pointerLocation,
                pointerRef.current.x,
                pointerRef.current.y
            );

            gl.uniform1f(radiusLocation, radius);
            gl.uniform1f(gridOpacityLocation, gridOpacity);
            gl.uniform1f(fillOpacityLocation, fillOpacity);

            gl.uniform3fv(colorLocation, rgb);
            gl.uniform3fv(gridColorLocation, gridRgb);

            gl.drawArrays(gl.TRIANGLES, 0, 6);

            animationFrame = requestAnimationFrame(render);
        };

        const resizeObserver = new ResizeObserver(resize);

        resizeObserver.observe(container);

        container.addEventListener('pointermove', handlePointerMove);
        container.addEventListener('pointerleave', handlePointerLeave);

        resize();
        render();

        return () => {
            cancelAnimationFrame(animationFrame);

            resizeObserver.disconnect();

            container.removeEventListener('pointermove', handlePointerMove);
            container.removeEventListener('pointerleave', handlePointerLeave);

            gl.deleteBuffer(buffer);
            gl.deleteProgram(program);
            gl.deleteShader(vertexShader);
            gl.deleteShader(fragmentShader);
        };
    }, [color, gridColor, radius, gridOpacity, fillOpacity]);

    return (
        <div
            ref={containerRef}
            className={`cursor-grid ${className}`}
            style={style}
        >
            <canvas
                ref={canvasRef}
                className="cursor-grid__canvas"
                aria-hidden="true"
            />

            <div className="cursor-grid__content">
                {children}
            </div>
        </div>
    );
}
