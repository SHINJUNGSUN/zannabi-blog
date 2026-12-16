// 블로그용 진입 파일: 원본 app.mjs에서 디오라마를 그리는 부분만 남겼다.
import * as T from './three.mjs'
import {city} from './city.mjs'
import {lens} from './lens.mjs'
import {lighting} from './light.mjs'
import {solar} from './climate.mjs'
import {governor} from './performance.mjs'
import {precipitation} from './sky.mjs'

const HOME = {yaw: -0.138, pitch: 0.427, zoom: 1, focus: new T.Vector3(0, 5.65, 0)}
const DISTANCE = 160
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))

function seoul() {
	const d = new Date(Date.now() + 32400000), m = d.getUTCMonth() + 1
	return {
		time: d.getUTCHours() + d.getUTCMinutes() / 60,
		season: m === 12 || m <= 2 ? 'winter' : m <= 5 ? 'spring' : m <= 8 ? 'summer' : 'fall',
	}
}

// Open-Meteo weather_code를 원본 climate.mjs의 decode()와 같은 이름으로 바꾼다.
function weatherOf(w) {
	if (!Number.isFinite(w)) return 'clear'
	return w <= 1 ? 'clear' : w <= 3 ? 'cloud' : w <= 48 ? 'fog' : w >= 95 ? 'storm' : (w >= 71 && w <= 77) || w === 85 || w === 86 ? 'snow' : 'rain'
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

// canvas에 디오라마를, fx에 비·눈을 그린다. WebGL을 못 쓰면 null을 돌려준다.
export function mount(canvas, fx) {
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
	let world, key = '', time = seoul().time, weather = 'clear', pixelScale = 1, anim = 0, lastTime = -1, raf = 0, invalidated = true
	// 현재 카메라와 목표 카메라. 목표 쪽을 바꾸면 매 프레임 부드럽게 따라간다.
	let yaw = HOME.yaw, pitch = HOME.pitch, zoom = HOME.zoom, dYaw = yaw, dPitch = pitch, dZoom = zoom
	const focus = HOME.focus.clone(), goal = focus.clone()
	let span = 86, band = -1

	function apply() {
		const {season} = seoul(), snow = weather === 'snow'
		const day = solar(time, new Date()), night = day.elevation < -.105
		wind.wet = weather === 'storm' ? 1 : weather === 'rain' ? .64 : 0
		const next = [season, night, snow].join()
		if (key !== next) {
			if (world) { scene.remove(world.root); dispose(world.root); for (const d of world.details) { d.high.dispose(); d.low.dispose(); d.mid.dispose() } }
			world = city(season, night, snow); scene.add(world.root)
			world.root.userData.visitSeed = Math.floor(Math.random() * 4294967296)
			world.root.userData.eventPreview = null
			const atlas = world.root.children.find(m => m.userData.print === 0)?.material.map
			if (atlas) atlas.onUpdate = () => { invalidated = true }
			key = next
		}
		world.wind.step(anim, wind, freeze); illuminate(time, weather, world, day)
		scene.fog = weather === 'fog' ? new T.Fog(0xb4bfcc, 129, 215) : wind.wet ? new T.Fog(0x9ba9bf, 155, 280) : null
		renderer.shadowMap.needsUpdate = true; invalidated = true
	}

	function frame() {
		const aspect = innerWidth / innerHeight
		span = Math.max(aspect < .7 ? 77 : 86, (innerHeight < 650 ? 63 : 57) * aspect)
		camera.aspect = aspect
		camera.fov = 2 * Math.atan(span / (2 * zoom * aspect * DISTANCE)) * 180 / Math.PI
		camera.updateProjectionMatrix()
		camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(DISTANCE).add(focus)
		camera.lookAt(focus); camera.updateMatrixWorld()
	}

	function size() {
		renderer.setDrawingBufferSize(innerWidth, innerHeight, Math.min(devicePixelRatio, innerWidth < 700 ? 1.3 : 1.65) * pixelScale)
		fx.width = innerWidth; fx.height = innerHeight
		frame(); invalidated = true
	}

	function tick(ms) {
		raf = requestAnimationFrame(tick)
		const dt = (ms - lastTime) / 1000
		if (document.hidden || dt < (innerWidth >= 800 ? .015 : .028)) return
		const moving = Math.abs(dZoom - zoom) + Math.abs(dYaw - yaw) + Math.abs(dPitch - pitch) + focus.distanceTo(goal) > .0002
		if (freeze && !moving && !invalidated && lastTime >= 0) return
		if (!freeze && lastTime > 0) {
			const next = adapt(dt, pixelScale, innerWidth < 800)
			if (next !== pixelScale) { pixelScale = next; size() }
		}
		invalidated = false; lastTime = ms
		const k = freeze ? 1 : 1 - Math.exp(-Math.min(dt, .1) * 10)
		zoom += (dZoom - zoom) * k; yaw += (dYaw - yaw) * k; pitch += (dPitch - pitch) * k; focus.lerp(goal, k)
		if (!moving) { zoom = dZoom; yaw = dYaw; pitch = dPitch; focus.copy(goal) }
		frame()
		const next = zoom < 1.55 ? 0 : zoom < 3.2 ? 1 : 2
		if (band !== next) { band = next; renderer.shadowMap.needsUpdate = true }
		if (!freeze) anim += Math.min(dt, .1)
		world.wind.step(anim, wind)
		world.update(anim, zoom, camera, renderer.shadowMap.needsUpdate, pixelScale, time, freeze)
		draw(scene, camera, world.dusk.value, pixelScale, zoom)
		fx.style.visibility = focus.y < -.48 ? 'hidden' : ''
		precipitation(fx, anim, Math.min(dt, .1), weather, wind, yaw, freeze)
	}

	// 원본 app.mjs의 조작: 드래그 회전, 오른쪽 버튼·Shift 드래그 이동, 두 손가락 확대, 휠 확대
	const magnify = f => { dZoom = clamp(dZoom * f, .6, 24) }
	const fingers = new Map()
	let dragged = false, pan = false
	const gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y) }
	const onWheel = e => { e.preventDefault(); magnify(Math.exp(-e.deltaY * .0012)) }
	const onMenu = e => e.preventDefault()
	const onDown = e => {
		canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, e)
		dragged = fingers.size > 1; pan = e.button === 2 || e.shiftKey
	}
	const onMove = e => {
		const p = fingers.get(e.pointerId)
		if (!p) return
		const dx = e.x - p.x, dy = e.y - p.y, old = fingers.size === 2 ? gap() : 0
		if (!dragged && Math.hypot(dx, dy) < 3) return
		dragged = true; fingers.set(e.pointerId, e)
		if (old) magnify(gap() / old)
		else if (pan) {
			const f = span / innerWidth / zoom
			goal.x -= f * (dx * Math.cos(yaw) + dy * Math.sin(yaw)); goal.z += f * (dx * Math.sin(yaw) - dy * Math.cos(yaw))
			goal.clamp(new T.Vector3(-34, -4, -24), new T.Vector3(34, 27, 24))
		} else { dYaw -= dx * .007; dPitch = clamp(dPitch + dy * .006, .12, 1.48) }
	}
	const onUp = e => fingers.delete(e.pointerId)
	const listeners = [['wheel', onWheel, {passive: false}], ['contextmenu', onMenu], ['pointerdown', onDown], ['pointermove', onMove], ['pointerup', onUp], ['pointercancel', onUp]]
	for (const [type, fn, opt] of listeners) canvas.addEventListener(type, fn, opt)

	const onVisible = () => { invalidated = true; lastTime = performance.now() }
	size(); apply(); raf = requestAnimationFrame(tick)
	addEventListener('resize', size)
	document.addEventListener('visibilitychange', onVisible)

	return {
		zoomIn() { magnify(1.28) },
		zoomOut() { magnify(.78) },
		// 시각(0~24시)과 Open-Meteo weather_code를 받아 조명·밤 불빛·비를 바꾼다.
		setSky(hours, weatherCode) {
			const next = weatherOf(weatherCode)
			if (hours === time && next === weather) return
			time = hours; weather = next; apply()
		},
		reset() { dYaw = yaw + Math.atan2(Math.sin(HOME.yaw - yaw), Math.cos(HOME.yaw - yaw)); dPitch = HOME.pitch; dZoom = HOME.zoom; goal.copy(HOME.focus) },
		dispose() {
			cancelAnimationFrame(raf)
			for (const [type, fn] of listeners) canvas.removeEventListener(type, fn)
			removeEventListener('resize', size)
			document.removeEventListener('visibilitychange', onVisible)
			if (world) dispose(world.root)
			renderer.dispose()
		},
	}
}
