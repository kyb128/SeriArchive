// Supabase 연결 정보
const SUPABASE_URL = "https://jlqukxmlzdzsqdlbatol.supabase.co";
const SUPABASE_KEY = "sb_publishable_YCGkdNtt_WOeTwdpLt_iyQ_R4RPxvUj";

// Supabase 연결
const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

// 데이터베이스 연결 테스트
async function testConnection() {
  const { data, error } = await db
    .from("matches")
    .select("*")
    .limit(1);

  if (error) {
    console.error("Supabase 연결 실패:", error);
  } else {
    console.log("Supabase 연결 성공!", data);
  }
}

testConnection();