"use client";

import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { User, Mail, Building, Clock, Eye, EyeOff } from 'lucide-react';

export default function TestInvitationLayoutPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [selectedLayout, setSelectedLayout] = useState(1);

  // Layout 1: Single Unified Card
  const Layout1 = () => (
    <div className="min-h-screen bg-[#EFEFEF] flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 w-full max-w-md">
        {/* Invitation Header */}
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <User className="w-8 h-8 text-blue-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">You're Invited!</h1>
          <p className="text-gray-600">Join openhub as a team member</p>
        </div>

        {/* Invitation Details */}
        <div className="bg-gray-50 rounded-lg p-4 mb-6 space-y-3">
          <div className="flex items-center gap-3">
            <User className="w-4 h-4 text-gray-500" />
            <div>
              <p className="text-sm text-gray-500">Invited by</p>
              <p className="font-medium text-gray-900">Punit Singh</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <Mail className="w-4 h-4 text-gray-500" />
            <div>
              <p className="text-sm text-gray-500">Email</p>
              <p className="font-medium text-gray-900">spunit2006@gmail.com</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <Building className="w-4 h-4 text-gray-500" />
            <div>
              <p className="text-sm text-gray-500">Agency</p>
              <p className="font-medium text-gray-900">openhub</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <Clock className="w-4 h-4 text-gray-500" />
            <p className="text-xs text-gray-500">Invitation expires 10/09/2025</p>
          </div>
        </div>

        {/* Signup Form */}
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="firstName" className="text-sm font-medium">First name</Label>
              <Input id="firstName" placeholder="First name" className="mt-1" />
            </div>
            <div>
              <Label htmlFor="lastName" className="text-sm font-medium">Last name</Label>
              <Input id="lastName" placeholder="Last name" className="mt-1" />
            </div>
          </div>
          
          <div>
            <Label htmlFor="email" className="text-sm font-medium">Email address</Label>
            <Input id="email" type="email" placeholder="Enter your email address" className="mt-1" />
          </div>
          
          <div>
            <Label htmlFor="password" className="text-sm font-medium">Password</Label>
            <div className="relative mt-1">
              <Input 
                id="password" 
                type={showPassword ? "text" : "password"} 
                placeholder="Enter your password" 
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          
          <Button className="w-full bg-gray-900 hover:bg-gray-800 text-white">
            Accept Invitation & Create Account
          </Button>
          
          <div className="text-center">
            <p className="text-sm text-gray-600">
              Already have an account? <a href="#" className="text-blue-600 hover:underline">Sign in</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  // Layout 2: Progressive Header + Form
  const Layout2 = () => (
    <div className="min-h-screen bg-[#EFEFEF] flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 w-full max-w-lg overflow-hidden">
        {/* Header Section */}
        <div className="bg-blue-50 px-8 py-6 border-b">
          <div className="text-center">
            <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-3">
              <User className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-xl font-bold text-gray-900 mb-1">Team Invitation</h1>
            <p className="text-blue-700 font-medium">openhub</p>
          </div>
          
          <div className="mt-4 grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-xs text-blue-600 font-medium">INVITED BY</p>
              <p className="text-sm text-gray-900 font-medium">Punit Singh</p>
            </div>
            <div>
              <p className="text-xs text-blue-600 font-medium">EMAIL</p>
              <p className="text-sm text-gray-900 font-medium">spunit2006@gmail.com</p>
            </div>
            <div>
              <p className="text-xs text-blue-600 font-medium">EXPIRES</p>
              <p className="text-sm text-gray-900 font-medium">10/09/2025</p>
            </div>
          </div>
        </div>

        {/* Form Section */}
        <div className="px-8 py-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Create Your Account</h2>
          
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="firstName" className="text-sm font-medium">First name</Label>
                <Input id="firstName" placeholder="First name" className="mt-1" />
              </div>
              <div>
                <Label htmlFor="lastName" className="text-sm font-medium">Last name</Label>
                <Input id="lastName" placeholder="Last name" className="mt-1" />
              </div>
            </div>
            
            <div>
              <Label htmlFor="email" className="text-sm font-medium">Email address</Label>
              <Input id="email" type="email" placeholder="Enter your email address" className="mt-1" />
            </div>
            
            <div>
              <Label htmlFor="password" className="text-sm font-medium">Password</Label>
              <div className="relative mt-1">
                <Input 
                  id="password" 
                  type={showPassword ? "text" : "password"} 
                  placeholder="Enter your password" 
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            
            <Button className="w-full bg-gray-900 hover:bg-gray-800 text-white">
              Join Team
            </Button>
            
            <div className="text-center">
              <p className="text-sm text-gray-600">
                Already have an account? <a href="#" className="text-blue-600 hover:underline">Sign in</a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // Layout 3: Side by Side Equal Heights
  const Layout3 = () => (
    <div className="min-h-screen bg-[#EFEFEF] flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-0 w-full max-w-4xl overflow-hidden">
        <div className="flex min-h-[600px]">
          {/* Left Panel - Invitation Details */}
          <div className="flex-1 bg-blue-50 p-8 flex flex-col justify-center">
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <User className="w-8 h-8 text-white" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">Welcome to the Team!</h1>
              <p className="text-blue-700">You've been invited to join openhub</p>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center">
                  <User className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-blue-600 font-medium">Invited by</p>
                  <p className="font-semibold text-gray-900">Punit Singh</p>
                </div>
              </div>
              
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center">
                  <Mail className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-blue-600 font-medium">Your email</p>
                  <p className="font-semibold text-gray-900">spunit2006@gmail.com</p>
                </div>
              </div>
              
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center">
                  <Building className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-blue-600 font-medium">Agency</p>
                  <p className="font-semibold text-gray-900">openhub</p>
                </div>
              </div>
            </div>
            
            <div className="mt-8 p-4 bg-white/50 rounded-lg">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-600" />
                <p className="text-sm text-gray-700">Invitation expires 10/09/2025</p>
              </div>
            </div>
          </div>

          {/* Right Panel - Signup Form */}
          <div className="flex-1 p-8 flex flex-col justify-center">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Create Your Account</h2>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="firstName" className="text-sm font-medium">First name</Label>
                  <Input id="firstName" placeholder="First name" className="mt-1" />
                </div>
                <div>
                  <Label htmlFor="lastName" className="text-sm font-medium">Last name</Label>
                  <Input id="lastName" placeholder="Last name" className="mt-1" />
                </div>
              </div>
              
              <div>
                <Label htmlFor="email" className="text-sm font-medium">Email address</Label>
                <Input id="email" type="email" placeholder="Enter your email address" className="mt-1" />
              </div>
              
              <div>
                <Label htmlFor="password" className="text-sm font-medium">Password</Label>
                <div className="relative mt-1">
                  <Input 
                    id="password" 
                    type={showPassword ? "text" : "password"} 
                    placeholder="Enter your password" 
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              
              <Button className="w-full bg-gray-900 hover:bg-gray-800 text-white mt-6">
                Accept Invitation & Join Team
              </Button>
              
              <div className="text-center">
                <p className="text-sm text-gray-600">
                  Already have an account? <a href="#" className="text-blue-600 hover:underline">Sign in</a>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div>
      {/* Layout Selector */}
      <div className="fixed top-4 left-4 z-50 bg-white rounded-lg shadow-lg p-4">
        <h3 className="font-medium text-gray-900 mb-3">Test Layouts</h3>
        <div className="space-y-2">
          <button
            onClick={() => setSelectedLayout(1)}
            className={`block w-full text-left px-3 py-2 rounded ${
              selectedLayout === 1 ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'
            }`}
          >
            Layout 1: Single Card
          </button>
          <button
            onClick={() => setSelectedLayout(2)}
            className={`block w-full text-left px-3 py-2 rounded ${
              selectedLayout === 2 ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'
            }`}
          >
            Layout 2: Header + Form
          </button>
          <button
            onClick={() => setSelectedLayout(3)}
            className={`block w-full text-left px-3 py-2 rounded ${
              selectedLayout === 3 ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'
            }`}
          >
            Layout 3: Side by Side
          </button>
        </div>
      </div>

      {/* Render Selected Layout */}
      {selectedLayout === 1 && <Layout1 />}
      {selectedLayout === 2 && <Layout2 />}
      {selectedLayout === 3 && <Layout3 />}
    </div>
  );
}