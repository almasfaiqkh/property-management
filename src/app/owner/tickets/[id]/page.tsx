"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter, useParams } from "next/navigation"
import { useSession } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { MessageSquare, Send, ArrowLeft } from "lucide-react"
import { toast } from "sonner"

interface Ticket {
    id: string
    title: string
    status: string
}

interface Message {
    id: string
    content: string
    createdAt: string
    sender: { id: string; name: string; role: string }
}

export default function OwnerTicketChatPage() {
    const { data: session, status } = useSession()
    const router = useRouter()
    const params = useParams()
    const ticketId = params?.id as string

    const [ticket, setTicket] = useState<Ticket | null>(null)
    const [messages, setMessages] = useState<Message[]>([])
    const [input, setInput] = useState("")
    const [isLoading, setIsLoading] = useState(true)
    const scrollRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (status === "unauthenticated") router.push("/login")
    }, [status, router])

    useEffect(() => {
        if (session && ticketId) {
            loadTicket()
            loadMessages()
            // Realtime updates via SSE
            const es = new EventSource(`/api/tickets/${ticketId}/messages/stream`)
            es.addEventListener("message", (e) => {
                try {
                    const payload = JSON.parse(e.data)
                    if (payload?.type === "deleted") {
                        toast.info("Ticket dihapus. Menutup chat.")
                        es.close()
                        router.replace("/owner/tickets")
                        return
                    }
                    if (payload?.type === "status" && (payload.status === "RESOLVED" || payload.status === "CLOSED")) {
                        toast.info("Ticket ditutup. Chat dinonaktifkan.")
                        es.close()
                        router.replace("/owner/tickets")
                        return
                    }
                    // Normal chat message
                    setMessages((prev) => [...prev, payload])
                    requestAnimationFrame(() => {
                        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" })
                    })
                } catch { }
            })
            return () => es.close()
        }
    }, [session, ticketId])

    const loadTicket = async () => {
        try {
            const res = await fetch(`/api/tickets/${ticketId}`)
            if (res.ok) {
                const data = await res.json()
                setTicket({ id: data.id, title: data.title, status: data.status })
                if (data.status === "RESOLVED" || data.status === "CLOSED") {
                    toast.info("Ticket sudah ditutup. Chat tidak tersedia.")
                    router.replace("/owner/tickets")
                }
            }
        } finally {
            setIsLoading(false)
        }
    }

    const loadMessages = async () => {
        try {
            const res = await fetch(`/api/tickets/${ticketId}/messages`)
            if (res.ok) {
                const data = await res.json()
                setMessages(data)
                // auto scroll to bottom
                requestAnimationFrame(() => {
                    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" })
                })
            }
        } catch { }
    }

    const sendMessage = async () => {
        const text = input.trim()
        if (!text) return
        setInput("")
        await fetch(`/api/tickets/${ticketId}/messages`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ content: text }),
        })
        loadMessages()
    }

    if (status === "loading" || isLoading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
            </div>
        )
    }

    if (!session || !ticket) return null

    const readOnly = (ticket?.status === "RESOLVED" || ticket?.status === "CLOSED")

    const statusColor: Record<string, string> = {
        OPEN: "bg-blue-100 text-blue-800",
        IN_PROGRESS: "bg-yellow-100 text-yellow-800",
        RESOLVED: "bg-green-100 text-green-800",
        CLOSED: "bg-gray-100 text-gray-800",
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <header className="bg-white shadow-sm border-b">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center h-16">
                        <div className="flex items-center">
                            <MessageSquare className="h-6 w-6 text-primary mr-3" />
                            <h1 className="text-lg font-semibold text-gray-900">Chat Ticket</h1>
                            <Badge className={`ml-3 ${statusColor[ticket.status] || ""}`}>{ticket.status}</Badge>
                        </div>
                        <div className="space-x-2">
                            <Button variant="outline" onClick={() => router.push("/owner/tickets")}>
                                <ArrowLeft className="h-4 w-4 mr-2" />Kembali
                            </Button>
                        </div>
                    </div>
                </div>
            </header>

            <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                <Card>
                    <CardHeader>
                        <CardTitle>{ticket.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div ref={scrollRef} className="h-[60vh] overflow-y-auto pr-2 space-y-4">
                            {messages.map((m) => {
                                const mine = m.sender.id === session.user.id
                                return (
                                    <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                                        <div className={`${mine ? "bg-primary text-white" : "bg-gray-100 text-gray-900"} max-w-[75%] rounded-lg px-3 py-2 shadow-sm`}>
                                            <div className="text-xs opacity-80 mb-1">{mine ? "Anda" : m.sender.name} • {new Date(m.createdAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</div>
                                            <div className="whitespace-pre-wrap break-all">{m.content}</div>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>

                        <div className="mt-4 flex items-center gap-2">
                            <Input
                                placeholder="Tulis pesan..."
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyDown={(e) => { if (e.key === "Enter" && !readOnly) sendMessage() }}
                                disabled={readOnly}
                            />
                            <Button onClick={sendMessage} disabled={readOnly}>
                                <Send className="h-4 w-4 mr-2" />
                                Kirim
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </main>
        </div>
    )
}
