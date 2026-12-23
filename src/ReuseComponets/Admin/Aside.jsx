'use client'

import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { useDispatch } from 'react-redux'
import axiosInstance from '@/config/axiosConfig'
import {
  LayoutDashboard,
  Layers,
  ShoppingBag,
  Users,
  ShoppingCart,
  ImageIcon,
  Ticket,
  LogOut,
  CirclePercent,
  FileText,
  Menu,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"


import { logoutAdmin } from '@/redux/AdminSlice'

const navItems = [
  { path: '/admin/dashboard', icon: <LayoutDashboard size={20} />, label: 'Dashboard' },
  { path: '/admin/categories', icon: <Layers size={20} />, label: 'Category' },
  { path: '/admin/product', icon: <ShoppingBag size={20} />, label: 'Products' },
  { path: '/admin/customers', icon: <Users size={20} />, label: 'Customers' },
  { path: '/admin/orders', icon: <ShoppingCart size={20} />, label: 'Orders' },
  { path: '/admin/coupons', icon: <Ticket size={20} />, label: 'Coupon' },
  { path: '/admin/offer', icon: <CirclePercent size={20} />, label: 'Offers' },
  { path: '/admin/report', icon: <FileText size={20} />, label: 'Report' },
  { path: '/admin/banner', icon: <ImageIcon size={20} />, label: 'Banner' },
]

// Rendered twice (mobile sheet and desktop sidebar), so it must not own any
// dialog itself: the logout confirmation lives once in the parent.
// eslint-disable-next-line react/prop-types
function NavContent({ onNavigate, onLogoutClick }) {
  return (
    <>
      <div className="pl-10 p-4 border-b">
        <img
          src="https://res.cloudinary.com/dupo7yv88/image/upload/v1732628978/logooo_vr8eur.png"
          alt="Logo"
          className="w-32 h-auto"
        />
      </div>
      <nav className="p-4">
        <ul className="space-y-2">
          {navItems.map((item) => (
            <li key={item.path}>
              <NavLink
                to={item.path}
                className={({ isActive }) => `
                  w-full flex items-center justify-start p-2 rounded-lg 
                  ${isActive ? 'bg-gray-200 text-black' : 'text-gray-600 hover:bg-gray-100'}
                `}
                onClick={onNavigate}
              >
                {item.icon}
                <span className="ml-2">{item.label}</span>
              </NavLink>
            </li>
          ))}
          <li>
            <button
              type="button"
              className="w-full flex items-center justify-start p-2 rounded-lg text-gray-600 hover:bg-gray-100"
              onClick={onLogoutClick}
            >
              <LogOut size={20} />
              <span className="ml-2">Logout</span>
            </button>
          </li>
        </ul>
      </nav>
    </>
  )
}

export default function Component() {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isLogoutDialogOpen, setIsLogoutDialogOpen] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const closeMobileMenu = () => setIsMobileMenuOpen(false)
  const openLogoutDialog = () => setIsLogoutDialogOpen(true)

  const handleLogout = async () => {
    if (isLoggingOut) return
    setIsLoggingOut(true)

    // Wait for the server to clear its cookies before showing the login page,
    // so a quick re-login can't race with this request.
    let serverLoggedOut = true
    try {
      await axiosInstance.post('/admin/logout')
    } catch (err) {
      serverLoggedOut = false
      console.error('Logout error:', err)
    }

    // Always end the session on this device, even if the request failed.
    setIsLoggingOut(false)
    setIsLogoutDialogOpen(false)
    dispatch(logoutAdmin())
    navigate('/admin', { replace: true })

    if (serverLoggedOut) {
      toast.success('Logged out successfully')
    } else {
      toast.warning('Logged out on this device, but the server could not be reached.')
    }
  }

  return (
    <>
      {/* Mobile Menu Button */}
      <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
        <SheetTrigger asChild>
          <Button variant="outline" size="icon" className="fixed top-4 left-4 z-40 lg:hidden">
            <Menu className="h-6 w-6" />
            <span className="sr-only">Toggle Menu</span>
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-64 p-0" aria-describedby={undefined}>
          <SheetTitle className="sr-only">Admin menu</SheetTitle>
          <NavContent onNavigate={closeMobileMenu} onLogoutClick={openLogoutDialog} />
        </SheetContent>
      </Sheet>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 h-screen bg-white shadow-md overflow-y-auto fixed left-0 top-0">
        <NavContent onNavigate={closeMobileMenu} onLogoutClick={openLogoutDialog} />
      </aside>

      {/* Single logout confirmation, shared by the mobile and desktop menus */}
      <Dialog
        open={isLogoutDialogOpen}
        onOpenChange={(open) => !isLoggingOut && setIsLogoutDialogOpen(open)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Logout</DialogTitle>
            <DialogDescription>
              Are you sure you want to log out? You will be redirected to the login page.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsLogoutDialogOpen(false)}
              disabled={isLoggingOut}
            >
              Cancel
            </Button>
            <Button onClick={handleLogout} disabled={isLoggingOut}>
              {isLoggingOut ? 'Logging out...' : 'Logout'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}