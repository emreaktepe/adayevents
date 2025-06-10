// Test storage buckets and documents
const { createClient } = require('@supabase/supabase-js')

const supabaseUrl = 'https://hevgqtdcgonawuxdugno.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhldmdxdGRjZ29uYXd1eGR1Z25vIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzEwNjkxNzMsImV4cCI6MjA0NjY0NTE3M30.ItEV4_O2-ZfvEUVdgMZI0c-5p7vdAYwWL7CjhckR-yk'

const supabase = createClient(supabaseUrl, supabaseKey)

async function testStorageAndDocuments() {
  console.log('🔍 Testing storage buckets and documents...')
  
  try {
    // 1. List all storage buckets
    const { data: buckets, error: bucketsError } = await supabase.storage.listBuckets()
    console.log('📦 Available buckets:', buckets?.map(b => b.name))
    if (bucketsError) console.error('❌ Buckets error:', bucketsError)
    
    // 2. Check application_documents table
    const { data: docs, error: docsError } = await supabase
      .from('application_documents')
      .select('*')
      .limit(10)
    
    console.log('📄 Application documents count:', docs?.length || 0)
    console.log('📄 Sample documents:', docs)
    if (docsError) console.error('❌ Documents error:', docsError)
    
    // 3. Check alumni table for test user
    const { data: alumni, error: alumniError } = await supabase
      .from('alumni')
      .select('id, member_id, first_name, last_name')
      .eq('member_id', 'BM250005')
      .single()
    
    console.log('👤 Test alumni found:', alumni)
    if (alumniError) console.error('❌ Alumni error:', alumniError)
    
    // 4. If alumni exists, check their documents
    if (alumni) {
      const { data: userDocs, error: userDocsError } = await supabase
        .from('application_documents')
        .select('*')
        .eq('alumni_id', alumni.id)
      
      console.log(`📄 Documents for ${alumni.member_id}:`, userDocs?.length || 0)
      console.log('📄 Document details:', userDocs)
      if (userDocsError) console.error('❌ User docs error:', userDocsError)
    }
    
  } catch (error) {
    console.error('❌ Test error:', error)
  }
}

testStorageAndDocuments() 