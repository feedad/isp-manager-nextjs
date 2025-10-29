"use client";

import Link from 'next/link';
import { useAuthSession } from '@/lib/auth-client';
import { Wifi, Phone, Mail, MapPin, Facebook, Twitter, Instagram } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface PublicLayoutProps {
  children: React.ReactNode;
}

export function PublicLayout({ children }: PublicLayoutProps) {
  const { isAuthenticated, isAdmin, isTechnician, isCustomer } = useAuthSession();

  // Redirect authenticated users to their respective dashboards
  if (isAuthenticated) {
    if (isAdmin) {
      return <div>Redirecting to admin dashboard...</div>;
    }
    if (isTechnician) {
      return <div>Redirecting to technician dashboard...</div>;
    }
    if (isCustomer) {
      return <div>Redirecting to customer portal...</div>;
    }
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <Link href="/" className="flex items-center">
              <Wifi className="h-8 w-8 text-primary" />
              <span className="ml-2 text-xl font-bold text-gray-900">
                ISP Management
              </span>
            </Link>

            {/* Navigation */}
            <nav className="hidden md:flex space-x-8">
              <Link
                href="/"
                className="text-gray-700 hover:text-primary px-3 py-2 text-sm font-medium"
              >
                Home
              </Link>
              <Link
                href="/packages"
                className="text-gray-700 hover:text-primary px-3 py-2 text-sm font-medium"
              >
                Packages
              </Link>
              <Link
                href="/about"
                className="text-gray-700 hover:text-primary px-3 py-2 text-sm font-medium"
              >
                About
              </Link>
              <Link
                href="/contact"
                className="text-gray-700 hover:text-primary px-3 py-2 text-sm font-medium"
              >
                Contact
              </Link>
            </nav>

            {/* Auth buttons */}
            <div className="flex items-center space-x-4">
              <Link href="/login">
                <Button variant="ghost">Sign In</Button>
              </Link>
              <Link href="/register">
                <Button>Sign Up</Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main>
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-gray-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {/* Company Info */}
            <div className="col-span-1 md:col-span-2">
              <div className="flex items-center mb-4">
                <Wifi className="h-8 w-8 text-primary" />
                <span className="ml-2 text-xl font-bold">ISP Management</span>
              </div>
              <p className="text-gray-300 mb-4">
                Providing reliable internet services and comprehensive ISP management solutions for businesses and residential customers.
              </p>
              <div className="flex space-x-4">
                <Facebook className="h-5 w-5 text-gray-400 hover:text-white cursor-pointer" />
                <Twitter className="h-5 w-5 text-gray-400 hover:text-white cursor-pointer" />
                <Instagram className="h-5 w-5 text-gray-400 hover:text-white cursor-pointer" />
              </div>
            </div>

            {/* Quick Links */}
            <div>
              <h3 className="text-lg font-semibold mb-4">Quick Links</h3>
              <ul className="space-y-2">
                <li>
                  <Link href="/packages" className="text-gray-300 hover:text-white">
                    Internet Packages
                  </Link>
                </li>
                <li>
                  <Link href="/support" className="text-gray-300 hover:text-white">
                    Customer Support
                  </Link>
                </li>
                <li>
                  <Link href="/coverage" className="text-gray-300 hover:text-white">
                    Coverage Area
                  </Link>
                </li>
                <li>
                  <Link href="/careers" className="text-gray-300 hover:text-white">
                    Careers
                  </Link>
                </li>
              </ul>
            </div>

            {/* Contact Info */}
            <div>
              <h3 className="text-lg font-semibold mb-4">Contact Us</h3>
              <div className="space-y-3">
                <div className="flex items-center">
                  <Phone className="h-5 w-5 mr-3 text-primary" />
                  <span className="text-gray-300">+62 812-3456-7890</span>
                </div>
                <div className="flex items-center">
                  <Mail className="h-5 w-5 mr-3 text-primary" />
                  <span className="text-gray-300">info@isp-management.com</span>
                </div>
                <div className="flex items-start">
                  <MapPin className="h-5 w-5 mr-3 text-primary mt-0.5" />
                  <span className="text-gray-300">
                    Jl. Technology No. 123<br />
                    Jakarta, Indonesia 12345
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Newsletter */}
          <div className="mt-8 pt-8 border-t border-gray-800">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              <div>
                <h3 className="text-lg font-semibold mb-2">Stay Updated</h3>
                <p className="text-gray-300">
                  Subscribe to our newsletter for the latest updates and offers.
                </p>
              </div>
              <div className="flex">
                <Input
                  type="email"
                  placeholder="Enter your email"
                  className="bg-gray-800 border-gray-700 text-white placeholder-gray-400 rounded-r-none"
                />
                <Button className="rounded-l-none">
                  Subscribe
                </Button>
              </div>
            </div>
          </div>

          {/* Copyright */}
          <div className="mt-8 pt-8 border-t border-gray-800 text-center text-gray-400">
            <p>&copy; 2024 ISP Management System. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}