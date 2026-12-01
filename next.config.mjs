import path from 'node:path'
import { fileURLToPath } from 'node:url'

/** @type {import('next').NextConfig} */
const rootDirectory = path.dirname(fileURLToPath(import.meta.url))

const nextConfig = {
	output: 'export',
	images: { unoptimized: true },
	webpack(config) {
		config.resolve.alias = {
			...config.resolve.alias,
			'@': path.join(rootDirectory, 'src')
		}
		return config
	}
}

export default nextConfig
