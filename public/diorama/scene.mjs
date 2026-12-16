// 블로그용 진입 파일: 원본 app.mjs에서 디오라마를 그리는 부분만 남겼다.
import * as T from './three.mjs'
import {city} from './city.mjs'
import {lens} from './lens.mjs'
import {lighting} from './light.mjs'
import {solar} from './climate.mjs'
import {governor} from './performance.mjs'

const FOCUS = new T.Vector3(0, 5.65, 0)
const YAW = -0.138, PITCH = 0.427, ZOOM = 1, DISTANCE = 160

function seoul() {
	const d = new Date(Date.now() + 32400000), m = d.getUTCMonth() + 1
	return {
		time: d.getUTCHours() + d.getUTCMinutes() / 60,
		season: m === 12 || m <= 2 ? 'winter' : m <= 5 ? 'spring' : m <= 8 ? 'summer' : 'fall',
	}
}

function dispose(g) {
	const geos = new Set()
	g.traverse(m => {
		if (m.isMesh || m.isPoints) {
			geos.add(m.geometry); m.material.map?.dispose(); m.material.dispose()
			if (m.isInstancedMesh) m.dispose()
		}
	})
	geos.forEach(m => m.dispose())
}

// canvas에 디오라마를 그린다. WebGL을 못 쓰면 null을 돌려준다.
export function mount(canvas) {
	let renderer
	const scene = new T.Scene(), camera = new T.PerspectiveCamera(20, 1, 1, 450)
	const hemi = new T.HemisphereLight(0xfff8fc, 0xd0c0d4, 1.74), sun = new T.DirectionalLight(0xffdeb2, 2.18)
	scene.add(hemi, sun)
	try {
		renderer = new T.WebGLRenderer({canvas, alpha: true, antialias: true, powerPreference: 'high-performance'})
	} catch {
		return null
	}
	renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.shadowMap.autoUpdate = false
	sun.castShadow = true
	Object.assign(sun.shadow.camera, {left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 170})
	sun.shadow.mapSize.setScalar(innerWidth < 700 ? 1024 : 2048); sun.shadow.normalBias = .075; sun.shadow.bias = -.00025

	const draw = lens(renderer), illuminate = lighting(scene, hemi, sun, renderer), adapt = governor()
	const freeze = matchMedia('(prefers-reduced-motion: reduce)').matches
	const wind = {wet: 0}
	let world, key = '', time = 0, pixelScale = 1, anim = 0, lastTime = -1, raf = 0, invalidated = true

	function apply() {
		const now = seoul()
		time = now.time
		const day = solar(time, new Date()), night = day.elevation < -.105
		const next = [now.season, night].join()
		if (key !== next) {
			if (world) { scene.remove(world.root); dispose(world.root); for (const d of world.details) { d.high.dispose(); d.low.dispose(); d.mid.dispose() } }
			world = city(now.season, night, false); scene.add(world.root)
			world.root.userData.visitSeed = Math.floor(Math.random() * 4294967296)
			world.root.userData.eventPreview = null
			const atlas = world.root.children.find(m => m.userData.print === 0)?.material.map
			if (atlas) atlas.onUpdate = () => { invalidated = true }
			key = next
		}
		world.wind.step(anim, wind, freeze); illuminate(time, 'clear', world, day)
		renderer.shadowMap.needsUpdate = true; invalidated = true
	}

	function size() {
		renderer.setDrawingBufferSize(innerWidth, innerHeight, Math.min(devicePixelRatio, innerWidth < 700 ? 1.3 : 1.65) * pixelScale)
		const aspect = innerWidth / innerHeight
		const span = Math.max(aspect < .7 ? 77 : 86, (innerHeight < 650 ? 63 : 57) * aspect)
		camera.aspect = aspect
		camera.fov = 2 * Math.atan(span / (2 * ZOOM * aspect * DISTANCE)) * 180 / Math.PI
		camera.updateProjectionMatrix()
		camera.position.set(Math.sin(YAW) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(YAW) * Math.cos(PITCH)).multiplyScalar(DISTANCE).add(FOCUS)
		camera.lookAt(FOCUS); camera.updateMatrixWorld()
		invalidated = true
	}

	function tick(ms) {
		raf = requestAnimationFrame(tick)
		const dt = (ms - lastTime) / 1000
		if (document.hidden || dt < (innerWidth >= 800 ? .015 : .028)) return
		if (freeze && !invalidated && lastTime >= 0) return
		if (!freeze && lastTime > 0) {
			const next = adapt(dt, pixelScale, innerWidth < 800)
			if (next !== pixelScale) { pixelScale = next; size() }
		}
		invalidated = false; lastTime = ms
		if (!freeze) anim += Math.min(dt, .1)
		world.wind.step(anim, wind)
		world.update(anim, ZOOM, camera, renderer.shadowMap.needsUpdate, pixelScale, time, freeze)
		draw(scene, camera, world.dusk.value, pixelScale, ZOOM)
	}

	const onVisible = () => { invalidated = true; lastTime = performance.now() }
	size(); apply(); raf = requestAnimationFrame(tick)
	const clock = setInterval(apply, 60000)
	addEventListener('resize', size)
	document.addEventListener('visibilitychange', onVisible)

	return {
		dispose() {
			cancelAnimationFrame(raf); clearInterval(clock)
			removeEventListener('resize', size)
			document.removeEventListener('visibilitychange', onVisible)
			if (world) dispose(world.root)
			renderer.dispose()
		},
	}
}
