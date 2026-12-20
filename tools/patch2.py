p = "tools/snake3d.html"
s = open(p).read()
# smaller, deeper-set eyes
s = s.replace("var socket = new THREE.Mesh(new THREE.SphereGeometry(0.050, 24, 18), darkSkin);",
              "var socket = new THREE.Mesh(new THREE.SphereGeometry(0.044, 24, 18), darkSkin);")
s = s.replace("var eye = new THREE.Mesh(new THREE.SphereGeometry(0.040, 28, 22), eyeMat);",
              "var eye = new THREE.Mesh(new THREE.SphereGeometry(0.033, 28, 22), eyeMat);")
s = s.replace("var pupil = new THREE.Mesh(new THREE.SphereGeometry(0.031, 20, 16), pupilMat);",
              "var pupil = new THREE.Mesh(new THREE.SphereGeometry(0.026, 20, 16), pupilMat);")
# shorter fangs
s = s.replace("new THREE.Vector3(s * 0.040, -0.060, 0.500),\n        new THREE.Vector3(s * 0.042, -0.104, 0.490),\n        new THREE.Vector3(s * 0.038, -0.140, 0.474)",
              "new THREE.Vector3(s * 0.040, -0.058, 0.500),\n        new THREE.Vector3(s * 0.042, -0.092, 0.492),\n        new THREE.Vector3(s * 0.038, -0.118, 0.480)")
s = s.replace("ft.position.set(s * 0.038, -0.154, 0.470);", "ft.position.set(s * 0.038, -0.130, 0.477);")
# three-quarter side hero shot
s = s.replace('else frame(scene, new THREE.Vector3(0.36, 0.18, 1.0), 1.04);',
              'else frame(scene, new THREE.Vector3(0.92, 0.20, 0.62), 1.04);')
open(p, "w").write(s)
print("ok")
