import silhouette from '../assets/mobility-silhouette.png'

// The stretching silhouette from the owner's own artwork, cut out with a
// transparent background and painted with the app's blue-to-teal gradient
// (CSS mask in index.css, .mobility-silhouette). It replaces the dumbbell
// placeholder wherever an exercise has no media yet, the Exercises tab icon
// and the Daily mobility shortcut. `plain` paints it in currentColor instead
// (the tab bar, where inactive tabs are grey-blue and the active one takes
// the gradient through CSS).
export default function MobilitySilhouette({ className = '', plain = false, style }) {
  return <span aria-hidden="true" className={'mobility-silhouette' + (plain ? ' plain' : '') + (className ? ' ' + className : '')}
    style={{ '--sil': `url(${silhouette})`, ...style }} />
}
