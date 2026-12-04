import process from 'node:process'
import { serve } from 'srvx'
import handler from '../dist/server/entry-server.js'

const port = Number(process.env.PORT ?? 3000)
const hostname = process.env.HOST ?? '127.0.0.1'

serve({ fetch: (request) => handler.fetch(request), port, hostname })
