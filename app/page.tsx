"use client"

import type React from "react"
import { useState } from "react"
import { useSignUp, useSignIn } from "@clerk/nextjs"
import { useRouter } from "next/navigation"
import { Loader2, Film, Check, ArrowRight, Sparkles, Mail, Lock, User } from "lucide-react"

export default function LandingPage() {
  const [isSignIn, setIsSignIn] = useState(true)
  const { isLoaded, signUp, setActive } = useSignUp()
  const { signIn } = useSignIn()
  const router = useRouter()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [pendingVerification, setPendingVerification] = useState(false)
  const [code, setCode] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isLoaded) return
    setIsLoading(true)

    try {
      await signUp.create({
        firstName,
        lastName,
        emailAddress: email,
        password,
      })

      await signUp.prepareEmailAddressVerification({ strategy: "email_code" })
      setPendingVerification(true)
    } catch (err: any) {
      setError(err.errors[0]?.longMessage || "Something went wrong.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleVerification = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isLoaded) return
    setIsLoading(true)

    try {
      const completeSignUp = await signUp.attemptEmailAddressVerification({ code })
      if (completeSignUp.status === "complete") {
        await setActive({ session: completeSignUp.createdSessionId })
        router.push("/dashboard")
      } else {
        console.error(JSON.stringify(completeSignUp, null, 2))
      }
    } catch (err: any) {
      setError(err.errors[0]?.longMessage || "Verification failed.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!signIn) return
    setIsLoading(true)

    try {
      const result = await signIn.create({
        identifier: email,
        password,
      })

      if (result.status === "complete") {
        await setActive({ session: result.createdSessionId })
        router.push("/dashboard")
      } else {
        console.error(JSON.stringify(result, null, 2))
      }
    } catch (err: any) {
      setError(err.errors[0]?.longMessage || "Sign-in failed.")
    } finally {
      setIsLoading(false)
    }
  }

  const signInWith = (strategy: "oauth_google" | "oauth_github") => {
    if (!signIn) return
    return signIn.authenticateWithRedirect({
      strategy,
      redirectUrl: "/sso-callback",
      redirectUrlComplete: "/dashboard",
    })
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-950">
      {/* Animated background elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 right-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl"></div>
      </div>

      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 border-b border-slate-800/30 backdrop-blur-xl bg-slate-950/60">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 via-blue-500 to-purple-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <Film className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
              Genesis AI
            </span>
          </div>
          <div className="hidden md:flex items-center gap-8">
            <a href="#" className="text-slate-400 hover:text-cyan-400 transition-colors text-sm font-medium">
              Features
            </a>
            <a href="#" className="text-slate-400 hover:text-cyan-400 transition-colors text-sm font-medium">
              Pricing
            </a>
            <a href="#" className="text-slate-400 hover:text-cyan-400 transition-colors text-sm font-medium">
              Docs
            </a>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="relative pt-32 pb-16 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center">
          {/* Left Side - Hero Content */}
          <div className="space-y-8 lg:space-y-10">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-gradient-to-r from-cyan-500/10 to-blue-500/10 border border-cyan-500/30 w-fit hover:border-cyan-500/50 transition-colors">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <span className="text-sm font-medium text-cyan-300">Powered by advanced AI</span>
            </div>

            {/* Heading */}
            <div className="space-y-6">
              <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold text-white leading-tight text-balance">
                The AI-Powered Pre-Production Studio
              </h1>
              <p className="text-lg sm:text-xl text-slate-300 leading-relaxed text-balance max-w-xl">
                From script to storyboard to presentation, Genesis brings your vision to life 10x faster. The ultimate
                toolkit for modern filmmakers and content creators.
              </p>
            </div>

            {/* Features List */}
            <div className="space-y-4 pt-4">
              {[
                "AI-Powered Script Enhancement",
                "Instant Storyboard Generation",
                "Multi-Voice Audio Drama Creation",
              ].map((feature, i) => (
                <div key={i} className="flex items-center gap-4 group">
                  <div className="w-6 h-6 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center flex-shrink-0 shadow-lg shadow-cyan-500/20 group-hover:shadow-cyan-500/40 transition-shadow">
                    <Check className="w-3.5 h-3.5 text-white" />
                  </div>
                  <span className="text-slate-200 font-medium">{feature}</span>
                </div>
              ))}
            </div>

            {/* CTA Button */}
            <div className="pt-6">
              <button className="group inline-flex items-center gap-3 px-8 py-4 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 text-white font-semibold hover:shadow-2xl hover:shadow-cyan-500/30 transition-all hover:scale-105 active:scale-95">
                Get Started Free
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>

          {/* Right Side - Auth Form */}
          <div className="lg:sticky lg:top-32">
            <div className="bg-gradient-to-br from-slate-800/40 via-slate-900/40 to-blue-900/20 backdrop-blur-2xl rounded-2xl p-8 sm:p-10 border border-slate-700/40 shadow-2xl hover:border-slate-700/60 transition-colors">
              {!pendingVerification && (
                <>
                  {/* Tab Toggle */}
                  <div className="flex gap-2 mb-8 bg-slate-900/60 p-1.5 rounded-xl border border-slate-700/40">
                    <button
                      onClick={() => {
                        setIsSignIn(true)
                        setError("")
                      }}
                      className={`flex-1 py-2.5 px-4 rounded-lg font-semibold transition-all text-sm ${
                        isSignIn
                          ? "bg-gradient-to-r from-cyan-400 to-blue-500 text-white shadow-lg shadow-cyan-500/30"
                          : "text-slate-400 hover:text-slate-300"
                      }`}
                    >
                      Sign In
                    </button>
                    <button
                      onClick={() => {
                        setIsSignIn(false)
                        setError("")
                      }}
                      className={`flex-1 py-2.5 px-4 rounded-lg font-semibold transition-all text-sm ${
                        !isSignIn
                          ? "bg-gradient-to-r from-cyan-400 to-blue-500 text-white shadow-lg shadow-cyan-500/30"
                          : "text-slate-400 hover:text-slate-300"
                      }`}
                    >
                      Sign Up
                    </button>
                  </div>

                  {error && (
                    <div className="mb-6 p-4 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-sm font-medium">
                      {error}
                    </div>
                  )}

                  {/* Form */}
                  <form onSubmit={isSignIn ? handleSignIn : handleSignUp} className="space-y-4">
                    {!isSignIn && (
                      <div className="grid grid-cols-2 gap-3">
                        <div className="relative">
                          <User className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                          <input
                            type="text"
                            value={firstName}
                            onChange={(e) => setFirstName(e.target.value)}
                            placeholder="First Name"
                            required
                            className="w-full pl-10 pr-4 py-3 bg-slate-900/50 border border-slate-700/50 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400/50 focus:border-cyan-400/50 transition-all text-sm"
                          />
                        </div>
                        <div className="relative">
                          <User className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                          <input
                            type="text"
                            value={lastName}
                            onChange={(e) => setLastName(e.target.value)}
                            placeholder="Last Name"
                            required
                            className="w-full pl-10 pr-4 py-3 bg-slate-900/50 border border-slate-700/50 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400/50 focus:border-cyan-400/50 transition-all text-sm"
                          />
                        </div>
                      </div>
                    )}
                    <div className="relative">
                      <Mail className="absolute left-3 top-3.5 w-4 h-4 text-slate-500" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Email Address"
                        required
                        className="w-full pl-10 pr-4 py-3 bg-slate-900/50 border border-slate-700/50 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400/50 focus:border-cyan-400/50 transition-all text-sm"
                      />
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3.5 w-4 h-4 text-slate-500" />
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Password"
                        required
                        className="w-full pl-10 pr-4 py-3 bg-slate-900/50 border border-slate-700/50 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400/50 focus:border-cyan-400/50 transition-all text-sm"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full py-3 bg-gradient-to-r from-cyan-400 to-blue-500 text-white rounded-lg hover:shadow-lg hover:shadow-cyan-500/40 transition-all font-semibold flex items-center justify-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:scale-[1.02] active:scale-95"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Processing...
                        </>
                      ) : isSignIn ? (
                        "Sign In"
                      ) : (
                        "Create Account"
                      )}
                    </button>
                  </form>

                  {/* Divider */}
                  <div className="relative my-7">
                    <div className="absolute inset-0 flex items-center">
                      <span className="w-full border-t border-slate-700/40"></span>
                    </div>
                    <div className="relative flex justify-center">
                      <span className="bg-slate-900/60 px-3 text-xs text-slate-400 uppercase tracking-widest font-semibold">
                        Or continue with
                      </span>
                    </div>
                  </div>

                  {/* OAuth Buttons */}
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => signInWith("oauth_google")}
                      className="w-full py-3 bg-slate-900/50 border border-slate-700/50 text-white rounded-lg hover:bg-slate-800/60 hover:border-slate-600/50 transition-all font-semibold text-sm hover:shadow-lg hover:shadow-slate-900/50"
                    >
                      Google
                    </button>
                    <button
                      onClick={() => signInWith("oauth_github")}
                      className="w-full py-3 bg-slate-900/50 border border-slate-700/50 text-white rounded-lg hover:bg-slate-800/60 hover:border-slate-600/50 transition-all font-semibold text-sm hover:shadow-lg hover:shadow-slate-900/50"
                    >
                      GitHub
                    </button>
                  </div>
                </>
              )}

              {/* Verification State */}
              {pendingVerification && (
                <div className="space-y-6">
                  <div className="space-y-3">
                    <h2 className="text-2xl font-bold text-white">Verify Your Email</h2>
                    <p className="text-slate-300 text-sm leading-relaxed">
                      A verification code has been sent to your email address. Please enter it below to complete your
                      registration.
                    </p>
                  </div>

                  {error && (
                    <div className="p-4 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-sm font-medium">
                      {error}
                    </div>
                  )}

                  <form onSubmit={handleVerification} className="space-y-4">
                    <div className="relative">
                      <input
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        placeholder="Enter Verification Code"
                        required
                        className="w-full px-4 py-3 bg-slate-900/50 border border-slate-700/50 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400/50 focus:border-cyan-400/50 transition-all text-sm text-center tracking-widest font-mono"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full py-3 bg-gradient-to-r from-cyan-400 to-blue-500 text-white rounded-lg hover:shadow-lg hover:shadow-cyan-500/40 transition-all font-semibold flex items-center justify-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:scale-[1.02] active:scale-95"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Verifying...
                        </>
                      ) : (
                        "Verify and Sign Up"
                      )}
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
