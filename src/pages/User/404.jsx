import { motion, useReducedMotion } from "framer-motion"
import { ShoppingBag, Shirt, Home } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

// Shown inside the store layout (site header and footer around it). One short
// entrance animation; nothing keeps moving once it has appeared.
export default function NotFound() {
  const navigate = useNavigate()
  const reduceMotion = useReducedMotion()
  const enter = (delay) =>
    reduceMotion
      ? {}
      : { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.35, delay } }

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center bg-gradient-to-b from-primary/10 to-background px-4 py-16">
      <div className="text-center space-y-8">
        <motion.div className="relative" {...enter(0)}>
          <Shirt className="w-32 h-32 text-primary mx-auto" aria-hidden="true" />
          <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-6xl font-bold">
            404
          </span>
        </motion.div>

        <motion.div className="space-y-4" {...enter(0.1)}>
          <h1 className="text-4xl font-bold tracking-tighter">Oops! Page Not Found</h1>
          <p className="text-muted-foreground text-lg max-w-md mx-auto">
            Looks like this page took a fashion break! Let&apos;s get you back to our latest styles.
          </p>
        </motion.div>

        <motion.div className="flex flex-wrap gap-4 justify-center" {...enter(0.2)}>
          <button
            onClick={() => navigate('/')}
            className="inline-flex items-center justify-center rounded-full bg-primary px-8 py-3 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <Home className="mr-2 h-4 w-4" aria-hidden="true" />
            Back to Home
          </button>
          <button
            onClick={() => navigate('/shop')}
            className="inline-flex items-center justify-center rounded-full border border-input bg-background px-8 py-3 text-sm font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <ShoppingBag className="mr-2 h-4 w-4" aria-hidden="true" />
            View Collection
          </button>
        </motion.div>
      </div>
    </div>
  )
}
