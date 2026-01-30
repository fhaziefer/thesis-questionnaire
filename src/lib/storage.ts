import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'

const REGION = process.env.S3_REGION || 'auto'
const ENDPOINT = process.env.S3_ENDPOINT
const ACCESS_KEY_ID = process.env.S3_ACCESS_KEY_ID
const SECRET_ACCESS_KEY = process.env.S3_SECRET_ACCESS_KEY
const BUCKET = process.env.S3_BUCKET || 'backups'

export const s3Client = (ACCESS_KEY_ID && SECRET_ACCESS_KEY)
    ? new S3Client({
        region: REGION,
        endpoint: ENDPOINT,
        credentials: {
            accessKeyId: ACCESS_KEY_ID,
            secretAccessKey: SECRET_ACCESS_KEY
        },
        forcePathStyle: true // Needed for some S3-compatible providers (MinIO, etc.)
    })
    : null

export async function uploadToStorage(key: string, body: string | Buffer, contentType: string = 'text/csv') {
    if (!s3Client) {
        console.warn('S3 Client not configured. Skipping upload.')
        return { success: false, error: 'S3 Not Configured' }
    }

    try {
        await s3Client.send(new PutObjectCommand({
            Bucket: BUCKET,
            Key: key,
            Body: body,
            ContentType: contentType
        }))
        return { success: true }
    } catch (error) {
        console.error('S3 Upload Error:', error)
        return { success: false, error: 'Upload Failed' }
    }
}
