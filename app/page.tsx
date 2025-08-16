"use client"

import { motion, useScroll } from "framer-motion"
import {
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  Code,
  Database,
  LineChart,
  Lock,
  Mail,
  MapPin,
  Phone,
  Github,
  Linkedin,
  ExternalLink,
} from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useEffect, useState } from "react"

export default function Home() {
  const [showScrollIndicator, setShowScrollIndicator] = useState(true)
  const { scrollY } = useScroll()

  useEffect(() => {
    const unsubscribe = scrollY.onChange((latest) => {
      setShowScrollIndicator(latest < window.innerHeight * 0.8)
    })
    return () => unsubscribe()
  }, [scrollY])

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Navigation */}
      <header className="fixed top-0 z-50 w-full border-b border-white/10 bg-black/50 backdrop-blur-xl">
        <div className="container flex h-16 items-center justify-between px-4">
          <Link className="flex items-center space-x-2 font-bold" href="/">
            <Code className="h-6 w-6 text-cyan-400" />
            <span>Maxim Pylypiuk</span>
          </Link>
          <div className="flex items-center space-x-6">
            <Link className="hidden text-sm hover:text-cyan-400 sm:block" href="#about">
              About
            </Link>
            <Link className="hidden text-sm hover:text-cyan-400 sm:block" href="#experience">
              Experience
            </Link>
            <Link className="hidden text-sm hover:text-cyan-400 sm:block" href="#projects">
              Projects
            </Link>
            <Button className="bg-gradient-to-r from-cyan-400 to-violet-500 text-black hover:from-cyan-500 hover:to-violet-600">
              Contact
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative flex min-h-screen items-center justify-center overflow-hidden pt-16">
        {/* Animated Elements */}
        <div className="absolute inset-0 overflow-hidden">
          {/* Curved Lines */}
          <svg className="absolute h-full w-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="grad1" x1="1" y1="0" x2="0" y2="0">
                <stop offset="0%" stopColor="#22d3ee" stopOpacity="0" />
                <stop offset="50%" stopColor="#22d3ee" stopOpacity="0.5" />
                <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="grad2" x1="1" y1="0" x2="0" y2="0">
                <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0" />
                <stop offset="50%" stopColor="#8b5cf6" stopOpacity="0.5" />
                <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
              </linearGradient>
            </defs>
            {/* Top Curves */}
            <motion.path
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{
                duration: 2,
                ease: "easeInOut",
                repeat: Number.POSITIVE_INFINITY,
                repeatType: "loop",
                repeatDelay: 1,
              }}
              d="M 100 100 Q 300 0 500 100 T 900 100"
              fill="none"
              stroke="url(#grad1)"
              strokeWidth="1"
            />
            <motion.path
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{
                duration: 2,
                ease: "easeInOut",
                repeat: Number.POSITIVE_INFINITY,
                repeatType: "loop",
                repeatDelay: 1,
                delay: 0.5,
              }}
              d="M 0 200 Q 200 100 400 200 T 800 200"
              fill="none"
              stroke="url(#grad2)"
              strokeWidth="1"
            />
            {/* Bottom Curves */}
            <motion.path
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{
                duration: 2,
                ease: "easeInOut",
                repeat: Number.POSITIVE_INFINITY,
                repeatType: "loop",
                repeatDelay: 1,
                delay: 1,
              }}
              d="M 100 600 Q 300 500 500 600 T 900 600"
              fill="none"
              stroke="url(#grad1)"
              strokeWidth="1"
            />
          </svg>

          {/* Straight Lines */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1 }}
            className="absolute inset-0"
          >
            {[...Array(3)].map((_, i) => (
              <motion.div
                key={i}
                initial={{ x: "100%", opacity: 0 }}
                animate={{
                  x: "-100%",
                  opacity: [0, 0.7, 0.7, 0],
                }}
                transition={{
                  duration: 2.5,
                  delay: i * 0.2,
                  repeat: Number.POSITIVE_INFINITY,
                  repeatType: "loop",
                  ease: "linear",
                }}
                className="absolute right-0"
                style={{
                  top: `${15 + i * 10}%`,
                  height: "1px",
                  width: "100%",
                  background: `linear-gradient(90deg, transparent, ${i % 2 === 0 ? "#22d3ee" : "#8b5cf6"}60, transparent)`,
                }}
              />
            ))}
          </motion.div>
        </div>

        {/* Animated Background */}
        <div className="absolute inset-0 z-[1]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 2 }}
            className="absolute -left-1/4 top-1/4 h-96 w-96 rounded-full bg-cyan-500/30 blur-3xl"
          />
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 2, delay: 0.5 }}
            className="absolute -right-1/4 top-1/2 h-96 w-96 rounded-full bg-violet-500/30 blur-3xl"
          />
        </div>

        {/* Content */}
        <div className="container relative z-[3] px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1 }}
            className="mx-auto max-w-3xl space-y-8"
          >
            <h1 className="text-4xl font-bold tracking-tighter sm:text-5xl md:text-6xl lg:text-7xl">Maxim Pylypiuk</h1>
            <p className="mx-auto max-w-2xl text-muted text-gray-400 sm:text-xl">{"Engineering Insight. Financial Discipline."}</p>
            <div className="flex justify-center space-x-4">
              <Button className="bg-gradient-to-r from-cyan-400 to-violet-500 text-lg text-black hover:from-cyan-500 hover:to-violet-600">
                View My Work
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
              <Button variant="outline" className="border-white/10 text-lg text-white hover:bg-white/10 bg-transparent">
                Download CV
              </Button>
            </div>
          </motion.div>
        </div>

        {/* Scroll Indicator */}
        {showScrollIndicator && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 1.5 }}
            className="absolute bottom-8 left-1/2 z-[3] flex -translate-x-1/2 flex-col items-center space-y-2"
          >
            <span className="text-sm text-gray-400">Scroll Down</span>
            <motion.div
              animate={{ y: [0, 10, 0] }}
              transition={{
                duration: 1.5,
                repeat: Number.POSITIVE_INFINITY,
                ease: "easeInOut",
              }}
            >
              <ArrowDown className="h-6 w-6 text-cyan-400" />
            </motion.div>
          </motion.div>
        )}
      </section>

      {/* About Section */}
      <section id="about" className="relative z-10 border-t border-white/10 bg-black py-24">
        <div className="container px-4">
          <div className="mx-auto max-w-4xl">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              viewport={{ once: true }}
              className="text-center mb-16"
            >
              <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl mb-4">About Me</h2>
              <p className="text-gray-400 text-lg max-w-2xl mx-auto">
                I'm a passionate engineer with a deep understanding of financial markets and technology. My unique blend
                of technical expertise and financial acumen allows me to build innovative solutions that bridge the gap
                between complex engineering systems and financial applications.
              </p>
            </motion.div>

            <div className="grid gap-8 md:grid-cols-2">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8 }}
                viewport={{ once: true }}
                className="space-y-6"
              >
                <h3 className="text-2xl font-bold text-cyan-400">Technical Skills</h3>
                <div className="space-y-4">
                  <div>
                    <h4 className="font-semibold mb-2">Programming Languages</h4>
                    <p className="text-gray-400">Python, JavaScript, TypeScript, Java, C++, SQL</p>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-2">Frameworks & Technologies</h4>
                    <p className="text-gray-400">React, Next.js, Node.js, Django, FastAPI, Docker, AWS</p>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-2">Financial Tools</h4>
                    <p className="text-gray-400">Bloomberg Terminal, Reuters, QuantLib, Pandas, NumPy</p>
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8 }}
                viewport={{ once: true }}
                className="space-y-6"
              >
                <h3 className="text-2xl font-bold text-violet-400">Financial Expertise</h3>
                <div className="space-y-4">
                  <div>
                    <h4 className="font-semibold mb-2">Markets</h4>
                    <p className="text-gray-400">Equity Markets, Fixed Income, Derivatives, FX Trading</p>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-2">Analysis</h4>
                    <p className="text-gray-400">Risk Management, Portfolio Optimization, Quantitative Analysis</p>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-2">Certifications</h4>
                    <p className="text-gray-400">CFA Level II Candidate, FRM Part I</p>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* Experience Section */}
      <section id="experience" className="relative z-10 border-t border-white/10 bg-black py-24">
        <div className="container px-4">
          <div className="mb-16 text-center">
            <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">Experience</h2>
            <p className="mt-4 text-gray-400">My professional journey in engineering and finance</p>
          </div>

          <div className="mx-auto max-w-4xl space-y-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              viewport={{ once: true }}
            >
              <Card className="border-white/10 bg-white/5 backdrop-blur-sm">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-xl text-white">Senior Software Engineer</CardTitle>
                      <CardDescription className="text-cyan-400">FinTech Solutions Inc.</CardDescription>
                    </div>
                    <span className="text-sm text-gray-400">2022 - Present</span>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-400 mb-4">
                    Led development of high-frequency trading systems and risk management platforms. Implemented
                    real-time data processing pipelines handling millions of transactions daily.
                  </p>
                  <ul className="space-y-2 text-sm text-gray-400">
                    <li className="flex items-center space-x-2">
                      <CheckCircle2 className="h-4 w-4 text-cyan-400" />
                      <span>Reduced system latency by 40% through optimization</span>
                    </li>
                    <li className="flex items-center space-x-2">
                      <CheckCircle2 className="h-4 w-4 text-cyan-400" />
                      <span>Built automated risk monitoring dashboard</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              viewport={{ once: true }}
            >
              <Card className="border-white/10 bg-white/5 backdrop-blur-sm">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-xl text-white">Quantitative Analyst</CardTitle>
                      <CardDescription className="text-violet-400">Investment Bank Corp</CardDescription>
                    </div>
                    <span className="text-sm text-gray-400">2020 - 2022</span>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-400 mb-4">
                    Developed pricing models for complex derivatives and implemented algorithmic trading strategies.
                    Collaborated with traders to optimize portfolio performance.
                  </p>
                  <ul className="space-y-2 text-sm text-gray-400">
                    <li className="flex items-center space-x-2">
                      <CheckCircle2 className="h-4 w-4 text-violet-400" />
                      <span>Created Monte Carlo simulation models</span>
                    </li>
                    <li className="flex items-center space-x-2">
                      <CheckCircle2 className="h-4 w-4 text-violet-400" />
                      <span>Improved trading algorithm performance by 25%</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              viewport={{ once: true }}
            >
              <Card className="border-white/10 bg-white/5 backdrop-blur-sm">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-xl text-white">Software Developer</CardTitle>
                      <CardDescription className="text-cyan-400">Tech Startup Ltd</CardDescription>
                    </div>
                    <span className="text-sm text-gray-400">2018 - 2020</span>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-400 mb-4">
                    Built full-stack web applications and mobile apps. Worked closely with product teams to deliver
                    user-centric solutions in an agile environment.
                  </p>
                  <ul className="space-y-2 text-sm text-gray-400">
                    <li className="flex items-center space-x-2">
                      <CheckCircle2 className="h-4 w-4 text-cyan-400" />
                      <span>Launched 3 successful mobile applications</span>
                    </li>
                    <li className="flex items-center space-x-2">
                      <CheckCircle2 className="h-4 w-4 text-cyan-400" />
                      <span>Mentored junior developers</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Projects Section */}
      <section id="projects" className="relative z-10 border-t border-white/10 bg-black py-24">
        <div className="container px-4">
          <div className="mb-16 text-center">
            <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">Featured Projects</h2>
            <p className="mt-4 text-gray-400">Some of my recent work combining engineering and finance</p>
          </div>

          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              viewport={{ once: true }}
            >
              <Card className="group border-white/10 bg-white/5 backdrop-blur-sm transition-colors hover:border-cyan-400/50 h-full">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <LineChart className="h-12 w-12 text-cyan-400" />
                    <ExternalLink className="h-5 w-5 text-gray-400 group-hover:text-cyan-400 transition-colors" />
                  </div>
                  <CardTitle className="text-xl text-white">Portfolio Optimizer</CardTitle>
                  <CardDescription>AI-powered portfolio optimization platform</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-400 mb-4">
                    Machine learning-based portfolio optimization tool that uses modern portfolio theory and risk parity
                    strategies to maximize returns while minimizing risk.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <span className="px-2 py-1 text-xs bg-cyan-400/20 text-cyan-400 rounded">Python</span>
                    <span className="px-2 py-1 text-xs bg-cyan-400/20 text-cyan-400 rounded">React</span>
                    <span className="px-2 py-1 text-xs bg-cyan-400/20 text-cyan-400 rounded">TensorFlow</span>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              viewport={{ once: true }}
            >
              <Card className="group border-white/10 bg-white/5 backdrop-blur-sm transition-colors hover:border-violet-400/50 h-full">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <Database className="h-12 w-12 text-violet-400" />
                    <ExternalLink className="h-5 w-5 text-gray-400 group-hover:text-violet-400 transition-colors" />
                  </div>
                  <CardTitle className="text-xl text-white">Real-time Trading Dashboard</CardTitle>
                  <CardDescription>Live market data visualization platform</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-400 mb-4">
                    Real-time trading dashboard with WebSocket connections, advanced charting, and algorithmic trading
                    capabilities for multiple asset classes.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <span className="px-2 py-1 text-xs bg-violet-400/20 text-violet-400 rounded">Next.js</span>
                    <span className="px-2 py-1 text-xs bg-violet-400/20 text-violet-400 rounded">WebSocket</span>
                    <span className="px-2 py-1 text-xs bg-violet-400/20 text-violet-400 rounded">D3.js</span>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              viewport={{ once: true }}
            >
              <Card className="group border-white/10 bg-white/5 backdrop-blur-sm transition-colors hover:border-cyan-400/50 h-full">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <Lock className="h-12 w-12 text-cyan-400" />
                    <ExternalLink className="h-5 w-5 text-gray-400 group-hover:text-cyan-400 transition-colors" />
                  </div>
                  <CardTitle className="text-xl text-white">Risk Management System</CardTitle>
                  <CardDescription>Enterprise-grade risk monitoring solution</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-400 mb-4">
                    Comprehensive risk management system with real-time monitoring, stress testing, and automated alert
                    systems for financial institutions.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <span className="px-2 py-1 text-xs bg-cyan-400/20 text-cyan-400 rounded">Java</span>
                    <span className="px-2 py-1 text-xs bg-cyan-400/20 text-cyan-400 rounded">Spring</span>
                    <span className="px-2 py-1 text-xs bg-cyan-400/20 text-cyan-400 rounded">PostgreSQL</span>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="relative z-10 border-t border-white/10 bg-black py-24">
        <div className="container px-4">
          <div className="mx-auto max-w-3xl rounded-2xl border border-white/10 bg-gradient-to-r from-cyan-950/50 to-violet-950/50 p-8 text-center backdrop-blur-sm md:p-12 lg:p-16">
            <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl">Let's Work Together</h2>
            <p className="mx-auto mt-4 max-w-xl text-gray-400">
              I'm always interested in discussing new opportunities, innovative projects, and collaborations in fintech
              and engineering.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
              <Button className="bg-gradient-to-r from-cyan-400 to-violet-500 text-black hover:from-cyan-500 hover:to-violet-600">
                <Mail className="mr-2 h-4 w-4" />
                Send Email
              </Button>
              <Button variant="outline" className="border-white/10 text-white hover:bg-white/10 bg-transparent" asChild>
                <Link href="https://github.com/pylymax" target="_blank" rel="noopener noreferrer">
                  <Github className="mr-2 h-4 w-4" />
                  View GitHub
                </Link>
              </Button>
              <Button variant="outline" className="border-white/10 text-white hover:bg-white/10 bg-transparent" asChild>
                <Link href="https://www.linkedin.com/in/maximpylypiuk/" target="_blank" rel="noopener noreferrer">
                  <Linkedin className="mr-2 h-4 w-4" />
                  LinkedIn
                </Link>
              </Button>
            </div>

            <div className="mt-8 flex flex-col sm:flex-row gap-6 justify-center text-sm text-gray-400">
              <div className="flex items-center justify-center space-x-2">
                <Mail className="h-4 w-4" />
                <span>{"pylypiuk@proton"}</span>
              </div>
              <div className="flex items-center justify-center space-x-2">
                <Phone className="h-4 w-4" />
                <span>+1 (555) 123-4567</span>
              </div>
              <div className="flex items-center justify-center space-x-2">
                <MapPin className="h-4 w-4" />
                <span>{"Hamilton, ON"}  </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-black py-8">
        <div className="container flex flex-col items-center justify-between space-y-4 px-4 md:flex-row md:space-y-0">
          <div className="flex items-center space-x-2">
            <Code className="h-6 w-6 text-cyan-400" />
            <span className="font-bold">Maxim Pylypiuk</span>
          </div>
          <p className="text-sm text-gray-400">© {new Date().getFullYear()} Maxim Pylypiuk. All rights reserved.</p>
          <div className="flex space-x-6">
            <Link className="text-sm text-gray-400 hover:text-cyan-400" href="#">
              Privacy
            </Link>
            <Link className="text-sm text-gray-400 hover:text-cyan-400" href="#">
              Terms
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
