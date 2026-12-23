import type { SVGProps } from 'react'

// Bonnet de Noël décoratif : posé de travers, la pointe retombe sur le côté
// et se balance doucement. Affiché seulement pendant les fêtes (voir lib/festive).
export default function SantaHat({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 100 84"
      aria-hidden="true"
      focusable="false"
      className={`santa-hat${className ? ` ${className}` : ''}`}
      {...props}
    >
      <g className="santa-hat-sway">
        <path
          className="santa-hat-cap"
          d="M10 68C16 36 38 8 66 8c16 0 26 12 24 30-1 6-6 9-10 6-2-9-8-15-16-14 8 10 16 24 22 38Z"
        />
        <path className="santa-hat-shade" d="M64 30c8 10 16 24 22 38H72c-2-14-4-26-8-38Z" />
        <circle className="santa-hat-pompom" cx="84" cy="46" r="10" />
        <rect className="santa-hat-fur" x="2" y="60" width="92" height="20" rx="10" />
      </g>
    </svg>
  )
}

