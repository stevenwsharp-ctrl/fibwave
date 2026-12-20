import ctypes as C, os,re
from pathlib import Path
os.environ['EGL_PLATFORM']='surfaceless'
egl=C.CDLL('libEGL.so.1')
gl=C.CDLL('libGLESv2.so.2')
P=C.c_void_p; I=C.c_int; U=C.c_uint
def fn(lib,name,restype,args):
 f=getattr(lib,name);f.restype=restype;f.argtypes=args;return f
display=fn(egl,'eglGetDisplay',P,[P])(None)
a,b=I(),I()
assert fn(egl,'eglInitialize',U,[P,C.POINTER(I),C.POINTER(I)])(display,C.byref(a),C.byref(b)), "EGL initialize"
assert fn(egl,'eglBindAPI',U,[U])(0x30A0)
attrs=(I*9)(0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3038)
config=P();count=I()
assert fn(egl,'eglChooseConfig',U,[P,C.POINTER(I),C.POINTER(P),I,C.POINTER(I)])(display,attrs,C.byref(config),1,C.byref(count)) and count.value
ctx=fn(egl,'eglCreateContext',P,[P,P,P,C.POINTER(I)])(display,config,None,(I*3)(0x3098,3,0x3038))
surf=fn(egl,'eglCreatePbufferSurface',P,[P,P,C.POINTER(I)])(display,config,(I*5)(0x3057,64,0x3056,64,0x3038))
assert ctx and surf
assert fn(egl,'eglMakeCurrent',U,[P,P,P,P])(display,surf,surf,ctx)
source=(Path(__file__).resolve().parents[1]/'index.html').read_text()
def extract(k, expr=''):
 return re.search(r'const '+k+'='+expr+r'`(.*?)`;',source,re.S).group(1)
vs=extract('FSQ_VS'); fs=extract('GLSL_HEAD')+extract('FS_CINEMA',r'GLSL_HEAD\+')
def compile(stype,txt):
 shader=fn(gl,'glCreateShader',U,[U])(stype)
 src=C.c_char_p(txt.encode())
 fn(gl,'glShaderSource',None,[U,I,C.POINTER(C.c_char_p),C.POINTER(I)])(shader,1,C.byref(src),None)
 fn(gl,'glCompileShader',None,[U])(shader)
 status=I()
 fn(gl,'glGetShaderiv',None,[U,U,C.POINTER(I)])(shader,0x8B81,C.byref(status))
 if not status.value:
  log=C.create_string_buffer(8192);fn(gl,'glGetShaderInfoLog',None,[U,I,C.POINTER(I),C.c_char_p])(shader,8192,None,log)
  raise RuntimeError(log.value.decode())
 return shader
v=compile(0x8B31,vs);f=compile(0x8B30,fs)
prog=fn(gl,'glCreateProgram',U,[])()
for s in (v,f):fn(gl,'glAttachShader',None,[U,U])(prog,s)
fn(gl,'glLinkProgram',None,[U])(prog)
status=I();fn(gl,'glGetProgramiv',None,[U,U,C.POINTER(I)])(prog,0x8B82,C.byref(status))
if not status.value:
 log=C.create_string_buffer(8192);fn(gl,'glGetProgramInfoLog',None,[U,I,C.POINTER(I),C.c_char_p])(prog,8192,None,log);raise RuntimeError(log.value.decode())
print('Cinematic Canvas: GLES 3 shader compiled and linked.')
