"""Generate original ZN ARENA game assets (procedural PBR textures, GLB meshes, WAV audio)."""
from pathlib import Path
import math, wave, os
import numpy as np
from PIL import Image, ImageFilter
import trimesh

ROOT = Path(__file__).resolve().parents[1]
TEX = ROOT / 'assets' / 'textures'
MODELS = ROOT / 'assets' / 'models'
AUDIO = ROOT / 'assets' / 'audio'
for p in (TEX, MODELS, AUDIO): p.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(7212026)

def periodic_noise(size, scale, seed_offset=0):
    """Low-frequency seamless noise generated at low resolution then tiled-up."""
    local = np.random.default_rng(7212026 + seed_offset)
    n = max(8, size // scale)
    a = local.random((n, n), dtype=np.float32)
    im = Image.fromarray(np.uint8(a * 255)).resize((size, size), Image.Resampling.BICUBIC)
    return np.asarray(im, dtype=np.float32) / 255.0

def texture(name, size, base, kind, seed):
    # Compose repeatable multi-scale noise and material-specific features.
    n1 = periodic_noise(size, 5, seed)
    n2 = periodic_noise(size, 13, seed+1)
    n3 = periodic_noise(size, 31, seed+2)
    fine = rng.random((size, size), dtype=np.float32)
    h = .44*n1 + .32*n2 + .18*n3 + .06*fine
    h = (h - h.mean()) / (h.std() + 1e-6)
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    if kind == 'grass':
        blades = (np.sin(xx*.31 + np.sin(yy*.03)*2) * .035 + np.sin(yy*.47 + xx*.07)*.025)
        patches = np.clip(h*.16 + blades, -.24, .24)
        rgb = np.stack([base[0]+patches*.58, base[1]+patches, base[2]+patches*.42], axis=-1)
        # Small leaf flecks and dry blades.
        fleck = periodic_noise(size, 2, seed+7) > .985
        rgb[fleck] *= np.array([1.14,1.12,.86], dtype=np.float32)
        height = h*.55 + blades*2
    elif kind == 'concrete':
        grain = h*.16 + np.sin(xx*.018+yy*.011)*.018
        rgb = np.stack([base[0]+grain, base[1]+grain, base[2]+grain], axis=-1)
        cracks = (np.abs(np.sin(xx*.022 + np.sin(yy*.013)*2) * np.sin(yy*.019)) < .012)
        rgb[cracks] *= .62
        speck = fine > .996
        rgb[speck] *= .62
        height = h*.35 + cracks.astype(np.float32)*.10
    elif kind == 'asphalt':
        grain = h*.13
        rgb = np.stack([base[0]+grain, base[1]+grain, base[2]+grain], axis=-1)
        pebble = fine > .985
        rgb[pebble] *= .67
        height = h*.4 + pebble.astype(np.float32)*.06
    elif kind == 'fabric':
        weave = (np.sin(xx*math.pi/3)*.035 + np.sin(yy*math.pi/3)*.035)
        grain = h*.08 + weave
        rgb = np.stack([base[0]+grain, base[1]+grain, base[2]+grain], axis=-1)
        height = h*.22 + weave*1.4
    elif kind == 'skin':
        pores = (fine-.5)*.032
        blush = np.sin(xx*.006)*.012 + np.sin(yy*.008)*.008
        grain = h*.035 + pores + blush
        rgb = np.stack([base[0]+grain, base[1]+grain*.85, base[2]+grain*.72], axis=-1)
        height = h*.08 + pores*2
    else:
        rgb = np.stack([base[0]+h*.1,base[1]+h*.1,base[2]+h*.1], axis=-1)
        height = h*.15
    rgb = np.clip(rgb*255, 0, 255).astype(np.uint8)
    albedo = Image.fromarray(rgb, 'RGB')
    albedo.save(TEX/f'{name}_albedo.jpg', quality=94, optimize=True, subsampling=0)
    # Derive a tangent-space-looking normal map from the height field.
    gy, gx = np.gradient(height)
    strength = 3.8 if kind in ('grass','concrete','asphalt') else 2.2
    nx = -gx*strength; ny = -gy*strength
    nz = np.ones_like(nx)
    norm = np.sqrt(nx*nx + ny*ny + nz*nz)
    normal = np.stack([nx/norm*.5+.5, ny/norm*.5+.5, nz/norm*.5+.5], axis=-1)
    normal_image = Image.fromarray(np.uint8(np.clip(normal*255,0,255)), 'RGB')
    if size > 2048: normal_image = normal_image.resize((2048,2048), Image.Resampling.LANCZOS)
    normal_image.save(TEX/f'{name}_normal.jpg', quality=90, optimize=False, subsampling=0)
    # Roughness is grayscale and useful for materials needing less specular response.
    rough = np.clip(.78 + (h-h.mean())*.12, .55, .98)
    rough_image = Image.fromarray(np.uint8(rough*255), 'L')
    if size > 2048: rough_image = rough_image.resize((2048,2048), Image.Resampling.LANCZOS)
    rough_image.save(TEX/f'{name}_roughness.jpg', quality=86, optimize=False)
    print('texture', name, size)

if os.environ.get('ZN_SKIP_TEXTURES') != '1':
    texture('grass', 4096, (.22,.34,.15), 'grass', 10)
    texture('concrete', 2048, (.43,.43,.40), 'concrete', 20)
    texture('asphalt', 2048, (.19,.20,.20), 'asphalt', 30)
    texture('linen', 2048, (.69,.66,.58), 'fabric', 40)
    texture('skin', 2048, (.69,.43,.31), 'skin', 50)

# ----- GLB asset utilities -----
def T(x=0,y=0,z=0):
    m=np.eye(4); m[:3,3]=[x,y,z]; return m

def color(mesh, rgba):
    mesh.visual.vertex_colors = np.tile(np.array(rgba, dtype=np.uint8), (len(mesh.vertices),1))
    return mesh

def ellipsoid(rx, ry, rz, rgba, subdivisions=2):
    m=trimesh.creation.icosphere(subdivisions=subdivisions, radius=1)
    m.apply_scale([rx,ry,rz]); color(m,rgba); return m

def boxmesh(sx,sy,sz,rgba):
    return color(trimesh.creation.box(extents=[sx,sy,sz]), rgba)

def cyl_y(radius, height, rgba, radius2=None, sections=20):
    m=trimesh.creation.cone(radius, height, sections=sections) if radius2 is None else trimesh.creation.cylinder(radius=radius,height=height,sections=sections)
    # trimesh cylinders are Z-up; rotate to Y-up.
    rot=trimesh.transformations.rotation_matrix(math.pi/2,[1,0,0]); m.apply_transform(rot); color(m,rgba); return m

def capsule_y(radius, height, rgba):
    m=trimesh.creation.capsule(height=height, radius=radius, count=[12,12])
    m.apply_transform(trimesh.transformations.rotation_matrix(-math.pi/2,[1,0,0]))
    color(m,rgba); return m

def cyl_z(radius, height, rgba, sections=20):
    return color(trimesh.creation.cylinder(radius=radius,height=height,sections=sections),rgba)

def add_node(scene, name, parent, pos=(0,0,0)):
    scene.graph.update(frame_to=name, frame_from=parent, matrix=T(*pos))

def add_part(scene, mesh, name, parent, pos=(0,0,0)):
    # Give every GLB mesh UVs so the runtime PBR albedo/normal/roughness maps actually render.
    vertices=np.asarray(mesh.vertices,dtype=np.float32)
    ext=np.ptp(vertices,axis=0)
    axes=sorted(range(3),key=lambda i: ext[i],reverse=True)[:2]
    denom=np.maximum(ext[axes],1e-5)
    uv=(vertices[:,axes]-vertices[:,axes].min(axis=0))/denom
    mesh.visual=trimesh.visual.texture.TextureVisuals(uv=uv)
    scene.add_geometry(mesh, node_name=name+'_node', geom_name=name, parent_node_name=parent, transform=T(*pos))

def make_character():
    s=trimesh.Scene(); s.graph.update(frame_to='characterRoot',frame_from='world',matrix=np.eye(4))
    root='characterRoot'
    # Palette: original white linen crime-drama lead, not a scan or replica of an actor.
    skin=(185,126,94,255); skin2=(151,91,69,255); linen=(221,211,188,255); shirt=(238,232,215,255)
    pants=(44,51,59,255); shoe=(18,21,24,255); hair=(26,23,22,255); metal=(183,145,70,255); dark=(31,35,39,255)
    # Legs with hip and knee pivots for runtime procedural animation.
    for side, label in [(-1,'left'),(1,'right')]:
        hip=f'{label}LegPivot'; knee=f'{label}KneePivot'
        add_node(s,hip,root,(side*.205,1.04,0)); add_node(s,knee,hip,(0,-.46,0))
        add_part(s,capsule_y(.145,.43,pants),f'pants_{label}_thigh',hip,(0,-.22,0))
        add_part(s,ellipsoid(.15,.14,.15,pants),f'pants_{label}_knee',knee,(0,0,0))
        add_part(s,capsule_y(.115,.43,pants),f'pants_{label}_shin',knee,(0,-.22,0))
        add_part(s,boxmesh(.27,.14,.43,shoe),f'shoe_{label}',knee,(0,-.49,.10))
        add_part(s,boxmesh(.23,.035,.34,(73,75,75,255)),f'sole_{label}',knee,(0,-.56,.11))
    # Tailored torso, shirt, lapels and collar.
    add_part(s,ellipsoid(.42,.30,.25,pants), 'pants_pelvis',root,(0,1.02,0))
    add_part(s,capsule_y(.37,.83,linen),'fabric_jacketTorso',root,(0,1.61,0))
    add_part(s,ellipsoid(.36,.42,.255,shirt),'fabric_shirtFront',root,(0,1.62,.075))
    add_part(s,boxmesh(.09,.68,.035,linen),'fabric_leftLapel',root,(-.14,1.65,.29))
    add_part(s,boxmesh(.09,.68,.035,linen),'fabric_rightLapel',root,(.14,1.65,.29))
    add_part(s,ellipsoid(.12,.13,.10,linen),'fabric_collarLeft',root,(-.11,2.03,.16))
    add_part(s,ellipsoid(.12,.13,.10,linen),'fabric_collarRight',root,(.11,2.03,.16))
    for j in range(4):
        add_part(s,ellipsoid(.018,.018,.012,metal,1),f'metal_button{j}',root,(0,1.80-j*.12,.32))
    add_part(s,boxmesh(.78,.09,.47,dark),'metal_belt',root,(0,1.12,0))
    add_part(s,boxmesh(.13,.12,.035,metal),'metal_buckle',root,(0,1.12,.245))
    # Gold chain is built from small beads across the upper chest.
    for i in range(13):
        u=(i-6)/6
        z=.245 + .07*(1-u*u)
        add_part(s,ellipsoid(.018,.025,.016,metal,1),f'metal_chain{i}',root,(u*.18,1.91-abs(u)*.055,z))
    # Neck and detailed face.
    add_part(s,cyl_y(.105,.19,skin), 'skin_neck',root,(0,2.08,0))
    add_part(s,ellipsoid(.235,.29,.215,skin,3),'skin_head',root,(0,2.39,.01))
    add_part(s,ellipsoid(.24,.10,.22,hair,2),'hair_cap',root,(0,2.63,-.005))
    add_part(s,ellipsoid(.235,.12,.18,hair,2),'hair_back',root,(0,2.30,-.09))
    # side-parted hair volume and temples
    add_part(s,ellipsoid(.065,.16,.20,hair,2),'hair_sideLeft',root,(-.205,2.48,-.005))
    add_part(s,ellipsoid(.065,.16,.20,hair,2),'hair_sideRight',root,(.205,2.48,-.005))
    add_part(s,boxmesh(.16,.025,.035,hair),'hair_part',root,(.055,2.70,.045))
    for side,label in [(-1,'left'),(1,'right')]:
        add_part(s,ellipsoid(.043,.065,.025,skin2),f'skin_ear_{label}',root,(side*.235,2.39,.005))
        add_part(s,ellipsoid(.034,.024,.018,(34,28,25,255),2),f'eye_{label}',root,(side*.087,2.42,.211))
        add_part(s,ellipsoid(.052,.018,.022,hair,2),f'hair_brow_{label}',root,(side*.088,2.465,.209))
        add_part(s,ellipsoid(.012,.012,.009,(20,18,17,255),1),f'eye_pupil_{label}',root,(side*.087,2.42,.229))
    add_part(s,ellipsoid(.042,.075,.05,skin), 'skin_nose',root,(0,2.36,.225))
    add_part(s,ellipsoid(.09,.021,.025,skin2), 'skin_upperLip',root,(0,2.285,.207))
    add_part(s,ellipsoid(.075,.018,.02,(55,39,32,255)), 'hair_moustache',root,(0,2.294,.228))
    add_part(s,ellipsoid(.085,.025,.02,skin2), 'skin_lowerLip',root,(0,2.255,.211))
    # Arm rigs. Arms are angled forward to support the weapon mount.
    for side,label in [(-1,'left'),(1,'right')]:
        shoulder=f'{label}ArmPivot'; elbow=f'{label}ElbowPivot'
        add_node(s,shoulder,root,(side*.39,1.94,.02)); add_node(s,elbow,shoulder,(side*.055,-.47,.07))
        add_part(s,ellipsoid(.18,.18,.18,linen),f'fabric_{label}Shoulder',shoulder,(0,-.045,0))
        add_part(s,capsule_y(.115,.43,linen),f'fabric_{label}UpperArm',shoulder,(side*.035,-.24,.04))
        add_part(s,ellipsoid(.125,.12,.13,skin),f'skin_{label}Elbow',elbow,(0,0,0))
        add_part(s,capsule_y(.09,.37,linen),f'fabric_{label}Forearm',elbow,(0,-.19,.07))
        add_part(s,ellipsoid(.085,.10,.085,skin),f'skin_{label}Hand',elbow,(0,-.39,.16))
        if label=='left':
            add_part(s,boxmesh(.19,.08,.17,(65,65,62,255)),'metal_watch',elbow,(-.005,-.31,.10))
    # Neckline / shirt details.
    add_part(s,ellipsoid(.05,.035,.025,metal),'metal_neckPendant',root,(0,1.80,.30))
    # Weapon mounting pivot, model sits on forward-right chest line.
    add_node(s,'weaponMount',root,(.28,1.27,.39))
    out=MODELS/'protagonist.glb'; s.export(out); print('model protagonist',out.stat().st_size)

def make_rifle():
    s=trimesh.Scene(); s.graph.update(frame_to='rifleRoot',frame_from='world',matrix=np.eye(4))
    root='rifleRoot'; black=(32,38,44,255); metal=(91,103,111,255); polymer=(46,49,47,255); gold=(133,106,58,255)
    add_part(s,boxmesh(.13,.14,.72,black),'rifle_receiver',root,(0,0,0))
    add_part(s,boxmesh(.09,.09,.42,metal),'rifle_handguard',root,(0,.01,.48))
    add_part(s,cyl_z(.025,.72,metal),'rifle_barrel',root,(0,.02,.83))
    add_part(s,cyl_z(.043,.12,black),'rifle_muzzle',root,(0,.02,1.22))
    add_part(s,boxmesh(.105,.22,.16,polymer),'rifle_magazine',root,(0,-.15,.02))
    add_part(s,boxmesh(.105,.21,.13,polymer),'rifle_stock',root,(0,-.005,-.39))
    add_part(s,boxmesh(.075,.22,.12,black),'rifle_grip',root,(0,-.16,-.12))
    add_part(s,boxmesh(.12,.075,.30,black),'rifle_topRail',root,(0,.105,.33))
    add_part(s,boxmesh(.085,.13,.19,metal),'rifle_optic',root,(0,.20,.30))
    add_part(s,boxmesh(.14,.035,.12,gold),'rifle_sight',root,(0,.13,.68))
    for side in [-1,1]:
        for z in [.25,.4,.55,.68]: add_part(s,boxmesh(.025,.035,.035,metal),f'rifle_rail_{side}_{z}',root,(side*.075,.03,z))
    out=MODELS/'assault_rifle.glb'; s.export(out); print('model rifle',out.stat().st_size)

def make_crate():
    s=trimesh.Scene(); s.graph.update(frame_to='crateRoot',frame_from='world',matrix=np.eye(4)); root='crateRoot'
    wood=(104,75,47,255); edge=(50,55,58,255); band=(148,133,105,255)
    add_part(s,boxmesh(1.1,.75,.85,wood),'crate_body',root,(0,0,0))
    for x in [-.48,.48]: add_part(s,boxmesh(.07,.82,.9,edge),f'crate_corner_{x}',root,(x,0,0))
    for y in [-.24,.24]: add_part(s,boxmesh(1.14,.055,.89,band),f'crate_band_{y}',root,(0,y,0))
    out=MODELS/'supply_crate.glb'; s.export(out); print('model crate',out.stat().st_size)

make_character(); make_rifle(); make_crate()

# ----- Original generated game audio -----
def write_wav(path, data, rate=44100):
    data=np.clip(data,-1,1)
    pcm=(data*32767).astype('<i2')
    with wave.open(str(path),'wb') as w:
        w.setnchannels(1);w.setsampwidth(2);w.setframerate(rate);w.writeframes(pcm.tobytes())

def noise(n, rate=44100): return rng.normal(0,1,n).astype(np.float32)
rate=44100
# gunshot: transient crack + low body + short noisy tail
n=int(.42*rate); t=np.arange(n)/rate
sig=noise(n)*np.exp(-t*20)*.34 + np.sin(2*np.pi*68*t)*np.exp(-t*13)*.52 + np.sin(2*np.pi*145*t)*np.exp(-t*24)*.16
sig[:int(.012*rate)] += noise(int(.012*rate))*.45*np.exp(-np.arange(int(.012*rate))/180)
write_wav(AUDIO/'rifle_shot.wav',sig)
# shell/click + magazine handling reload
n=int(1.15*rate); t=np.arange(n)/rate; sig=noise(n)*.012
for tm,f,a,d in [(.12,1800,.24,.035),(.32,650,.18,.06),(.61,1200,.20,.04),(.93,2200,.13,.03)]:
    i=int(tm*rate); end=min(n,i+int(d*rate)); tt=np.arange(end-i)/rate
    sig[i:end]+=np.sin(2*np.pi*f*tt)*a*np.exp(-tt*45)
write_wav(AUDIO/'reload.wav',sig)
# two-step footstep, gentle low thud and gravel
for name,seed in [('footstep',1),('pickup',2)]:
    n=int((.22 if name=='footstep' else .35)*rate); t=np.arange(n)/rate
    sig=noise(n)*np.exp(-t*27)*(.15 if name=='footstep' else .08)
    sig+=np.sin(2*np.pi*(92 if name=='footstep' else 820)*t)*np.exp(-t*(22 if name=='footstep' else 9))*(.38 if name=='footstep' else .16)
    write_wav(AUDIO/f'{name}.wav',sig)
# 10s outdoor ambience loop: filtered sea/wind bed with distant birdlike tones.
n=10*rate; t=np.arange(n)/rate; white=noise(n)
# simple moving average low-pass for wind bed
kernel=np.ones(700,dtype=np.float32)/700
wind=np.convolve(white,kernel,mode='same')*5
amb=wind*.30 + np.sin(2*np.pi*(.17*t))*0.025 + np.sin(2*np.pi*(.11*t))*0.025
for tm,f in [(1.2,1650),(4.8,2050),(7.1,1420)]:
    env=np.exp(-((t-tm)/.13)**2)
    amb += np.sin(2*np.pi*f*t)*env*.022
write_wav(AUDIO/'island_ambience.wav',amb)
print('audio',[(p.name,p.stat().st_size) for p in AUDIO.iterdir()])
