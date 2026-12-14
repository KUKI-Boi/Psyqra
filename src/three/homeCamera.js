export function homeKeyboardZoom({ width, height }, progress = 1) {
  return Math.min(2.65 * (1 + .40 * progress), width / height * 1.40 * (1 + .27 * progress))
}

// The showcase rotates from the last assembly pose during the homepage glide.
export function frameHomeKeyboard(camera, size, progress = 1, showcase = 0) {
  const distance = 28
  const pitch = .48 + .13 * progress + .025 * showcase
  const yaw = -.53 + .53 * progress + .115 * showcase
  const targetY = 1.55 - 1.15 * progress
  const targetZ = 3.15
  const horizontal = distance * Math.cos(pitch)
  camera.position.set(horizontal * Math.sin(yaw), targetY + distance * Math.sin(pitch),
    targetZ + horizontal * Math.cos(yaw))
  camera.lookAt(0, targetY, targetZ)
  camera.zoom = homeKeyboardZoom(size, progress)
  camera.updateProjectionMatrix()
}
