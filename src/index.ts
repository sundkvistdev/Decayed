import cubeVert from "./shaders/cubeVertShader.glsl";
import cubeFrag from "./shaders/cubeFragShader.glsl";

async function main() {
	const gameCanvas = document.querySelector("#game-canvas") as HTMLCanvasElement;
	const gl = gameCanvas.getContext("webgl2");

	if (gl === null)
		throw new Error("Could not obtain Web OpenGL 2 Context");

	gl.enable(gl.DEPTH_TEST);

	const createShader = (type: GLenum, src: string) => {
		const shader = gl.createShader(type);

		if (shader === null)
			throw new Error("Shader could not be created");

		gl.shaderSource(shader, src);
		gl.compileShader(shader);

		if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
			throw new Error(gl.getShaderInfoLog(shader) || "Shader Error");

		return shader;
	}

	const prog = gl.createProgram();

	if (prog === null)
		throw new Error("Could not create GL Program");

	gl.attachShader(prog, createShader(gl.VERTEX_SHADER, cubeVert));
	gl.attachShader(prog, createShader(gl.FRAGMENT_SHADER, cubeFrag));
	gl.linkProgram(prog);
	gl.useProgram(prog);

	const cubeVerts = new Float32Array([
		// x, y, z, r, g, b
		-1,-1, 1,  1,0,0,   1,-1, 1,  1,0,0,   1, 1, 1,  1,0,0,  -1, 1, 1,  1,0,0, // front red
		 1,-1,-1,  0,1,0,  -1,-1,-1,  0,1,0,  -1, 1,-1,  0,1,0,   1, 1,-1,  0,1,0, // back green
		-1, 1, 1,  0,0,1,   1, 1, 1,  0,0,1,   1, 1,-1,  0,0,1,  -1, 1,-1,  0,0,1, // top blue
		-1,-1,-1,  1,1,0,   1,-1,-1,  1,1,0,   1,-1, 1,  1,1,0,  -1,-1, 1,  1,1,0, // bottom yellow
		 1,-1, 1,  1,0,1,   1,-1,-1,  1,0,1,   1, 1,-1,  1,0,1,   1, 1, 1,  1,0,1, // right magenta
		-1,-1,-1,  0,1,1,  -1,-1, 1,  0,1,1,  -1, 1, 1,  0,1,1,  -1, 1,-1,  0,1,1, // left cyan
	])

	const cubeInds = new Uint16Array([
		0, 1, 2,  0, 2, 3,  4, 5, 6,  4, 6, 7,  8, 9, 10,  8, 10, 11,
		12, 13, 14,  12, 14, 15,  16, 17, 18,  16, 18, 19,  20, 21, 22,  20, 22, 23,
	]);

	const vertArrObj = gl.createVertexArray();
	gl.bindVertexArray(vertArrObj);

	const vertBufObj = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, vertBufObj);
	gl.bufferData(gl.ARRAY_BUFFER, cubeVerts, gl.STATIC_DRAW);

	gl.enableVertexAttribArray(0);
	gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
	gl.enableVertexAttribArray(1);
	gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);

	const elBufObj = gl.createBuffer();
	gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, elBufObj);
	gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, cubeInds, gl.STATIC_DRAW);

	const multiply = (a: Float32Array, b: Float32Array): Float32Array => {
		const arr = new Float32Array(16);
		for (let col = 0; col < 4; col++)
			for (let row = 0; row < 4; row++)
				arr[col * 4 + row] = a[row] * b[col * 4] + a[4 + row] * b[col * 4 + 1] + a[8 + row] * b[col * 4 + 2] + a[12 + row] * b[col * 4 + 3];
		return arr;
	};

	const perspective = (fieldOfView: number, aspect: number, near: number, far: number): Float32Array => {
		const f = 1 / Math.tan(fieldOfView / 2), nf = 1 / (near - far);
		return new Float32Array([
			f / aspect, 0, 0, 0, 0, f, 0, 0,
			0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0,
		]);
	};

	const translate = (x: number, y: number, z: number) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);

	const rotateX = (a: number) => {
		const c = Math.cos(a);
		const s = Math.sin(a);
		return new Float32Array([
			1, 0, 0, 0,
			0, c, s, 0,
			0, -s, c, 0,
			0, 0, 0, 1,
		]);
	};

	const rotateY = (a: number) => {
		const c = Math.cos(a);
		const s = Math.sin(a);
		return new Float32Array([
			c, 0, -s, 0,
			0, 1, 0, 0,
			s, 0, c, 0,
			0, 0, 0, 1,
		]);
	};

	const mvpLocation = gl.getUniformLocation(prog, "mvp");
	const projection = perspective(Math.PI / 4,  1, 0.1, 100);

	const generateFrame = (t: number) => {
		const a = t * 0.001;
		const mvp = multiply(projection, multiply(translate(0, 0, -6), multiply(rotateY(a), rotateX(a * 0.7))));

		gl.clearColor(0.1, 0.1, 0.12, 1);
		gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
		gl.uniformMatrix4fv(mvpLocation, false, mvp);
		gl.drawElements(gl.TRIANGLES, cubeInds.length, gl.UNSIGNED_SHORT, 0);

		requestAnimationFrame(generateFrame);
	};

	requestAnimationFrame(generateFrame);
}

main();
