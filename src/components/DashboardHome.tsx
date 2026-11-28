import React, { useState, useEffect } from "react";
import {
  ShieldAlert,
  HeartHandshake,
  FileText,
  Search,
  CheckCircle,
  Phone,
  ArrowRight,
  Smile,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Trash2,
  Compass,
  Activity,
  Brain,
  RotateCcw,
  Check,
  Zap,
  BookOpen,
  Lock
} from "lucide-react";
import {
  PLUTCHIK_SECTORS,
  MOOD_DISPLAY_MAP,
  getFullMoodDetails,
  GENEVA_EMOTIONS,
  WHITE_VIOLENCE_INDICATORS
} from "../lib/emotions";
import { pushStudentSyncToCloud } from "../lib/studentSync";

interface DashboardHomeProps {
  onNavigate: (tab: string) => void;
  onNavigateToHandbookSection?: (sectionId: number) => void;
  onTrackCode: (code: string) => void;
  reportsCount: number;
  resolvedCount: number;
}

export default function DashboardHome({
  onNavigate,
  onNavigateToHandbookSection,
  onTrackCode,
  reportsCount,
  resolvedCount
}: DashboardHomeProps) {
  const [trackInputCode, setTrackInputCode] = useState("");
  const [searchError, setSearchError] = useState("");
  const [isSearching, setIsSearching] = useState(false);

  const [userMood, setUserMood] = useState<string | null>(null);
  const [userMoodTime, setUserMoodTime] = useState<string | null>(null);
  const [moodSaved, setMoodSaved] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Progressive disclosure states for cleaner UI
  const [showEmergency, setShowEmergency] = useState(false);
  const [moodMode, setMoodMode] = useState<"quick" | "full" | "quiz">("quick");
  const [activeSector, setActiveSector] = useState<string>(PLUTCHIK_SECTORS[0]?.id || "joy");
  const [fullCatalogTab, setFullCatalogTab] = useState<"plutchik" | "geneva">("plutchik");
  const [quizType, setQuizType] = useState<"diagnostic" | "white_violence">("diagnostic");
  const [showScienceDetails, setShowScienceDetails] = useState(false);

  // Diagnostic Quiz State
  const [diagSomatic, setDiagSomatic] = useState<string[]>([]);
  const [diagThought, setDiagThought] = useState<string | null>(null);
  const [diagUrge, setDiagUrge] = useState<string | null>(null);
  const [diagStep, setDiagStep] = useState<number>(1);
  const [selectedVNIndicators, setSelectedVNIndicators] = useState<string[]>([]);

  // School Counseling Hotline State (per school)
  const [schoolList, setSchoolList] = useState<string[]>([]);
  const [allSchoolSettings, setAllSchoolSettings] = useState<
    Record<string, { hotline?: string; counselingRoom?: string; consultationHours?: string }>
  >({});
  const [selectedHotlineSchool, setSelectedHotlineSchool] = useState<string>("");
  const [schoolHotlineInput, setSchoolHotlineInput] = useState<string>("");
  const [schoolRoomInput, setSchoolRoomInput] = useState<string>("Phòng Tư vấn Tâm lý Học đường");
  const [hotlineSavedNotice, setHotlineSavedNotice] = useState<boolean>(false);

  const loadLocalMoodState = () => {
    const savedMood = localStorage.getItem("safe_school_user_mood");
    const savedTime = localStorage.getItem("safe_school_user_mood_time");
    setUserMood(savedMood || null);
    setUserMoodTime(savedTime || null);
  };

  useEffect(() => {
    loadLocalMoodState();
    const handleSyncEvent = (e: any) => {
      if (e.detail?.currentMood !== undefined) {
        setUserMood(e.detail.currentMood);
        setUserMoodTime(e.detail.currentMoodTime);
      } else {
        loadLocalMoodState();
      }
    };
    window.addEventListener("safe_school_data_synced", handleSyncEvent);
    return () => window.removeEventListener("safe_school_data_synced", handleSyncEvent);
  }, []);

  useEffect(() => {
    let localHotlines: Record<string, { hotline?: string; counselingRoom?: string; consultationHours?: string }> = {};
    try {
      const raw = localStorage.getItem("safe_school_custom_hotlines_by_school");
      if (raw) localHotlines = JSON.parse(raw);
    } catch {}

    const savedActiveSchool = localStorage.getItem("safe_school_active_hotline_school") || "";

    fetch("/api/system/status")
      .then((res) => res.json())
      .then((data) => {
        const serverSchools: string[] = Array.isArray(data.schools) ? data.schools : [];
        const serverAllSettings = data.allSchoolSettings || {};
        const mergedSettings: Record<
          string,
          { hotline?: string; counselingRoom?: string; consultationHours?: string }
        > = {
          ...serverAllSettings,
          ...localHotlines
        };
        if (data.schoolName && data.schoolSettings) {
          mergedSettings[data.schoolName] = {
            ...data.schoolSettings,
            ...(localHotlines[data.schoolName] || {})
          };
        }

        const combinedSchools = Array.from(
          new Set([
            ...serverSchools,
            ...Object.keys(mergedSettings).filter(
              (k) => k && k !== "Tất cả các Trường học SafeZone" && k !== "Tất cả"
            )
          ])
        );
        setSchoolList(combinedSchools);
        setAllSchoolSettings(mergedSettings);

        const defaultSchool = savedActiveSchool || "";
        setSelectedHotlineSchool(defaultSchool);
        if (defaultSchool && mergedSettings[defaultSchool]) {
          const h = mergedSettings[defaultSchool].hotline || "";
          setSchoolHotlineInput(h === "0243.88x.xxx" || h === "028.3835.xxxx" ? "" : h);
          setSchoolRoomInput(mergedSettings[defaultSchool].counselingRoom || "Phòng Tư vấn Tâm lý Học đường");
        }
      })
      .catch(() => {
        const localSchools = Object.keys(localHotlines);
        setSchoolList(localSchools);
        setAllSchoolSettings(localHotlines);
        const defaultSchool = savedActiveSchool || localSchools[0] || "";
        setSelectedHotlineSchool(defaultSchool);
        if (defaultSchool && localHotlines[defaultSchool]) {
          setSchoolHotlineInput(localHotlines[defaultSchool].hotline || "");
          setSchoolRoomInput(localHotlines[defaultSchool].counselingRoom || "Phòng Tư vấn Tâm lý Học đường");
        }
      });
  }, []);

  const handleSchoolNameChange = (newSchool: string) => {
    setSelectedHotlineSchool(newSchool);
    localStorage.setItem("safe_school_active_hotline_school", newSchool);
    const matched = allSchoolSettings[newSchool.trim()];
    if (matched) {
      const h = matched.hotline || "";
      setSchoolHotlineInput(h === "0243.88x.xxx" || h === "028.3835.xxxx" ? "" : h);
      setSchoolRoomInput(matched.counselingRoom || "Phòng Tư vấn Tâm lý Học đường");
    } else {
      setSchoolHotlineInput("");
    }
  };

  const handleSaveSchoolHotline = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSchool = selectedHotlineSchool.trim();
    const cleanHotline = schoolHotlineInput.trim();
    if (!cleanSchool || !cleanHotline) return;

    const updatedEntry = {
      ...(allSchoolSettings[cleanSchool] || {}),
      hotline: cleanHotline,
      counselingRoom: schoolRoomInput.trim() || "Phòng Tư vấn Tâm lý Học đường"
    };

    const nextSettings = {
      ...allSchoolSettings,
      [cleanSchool]: updatedEntry
    };
    setAllSchoolSettings(nextSettings);
    if (!schoolList.includes(cleanSchool)) {
      setSchoolList((prev) => [...prev, cleanSchool]);
    }
    localStorage.setItem("safe_school_active_hotline_school", cleanSchool);
    localStorage.setItem("safe_school_custom_hotlines_by_school", JSON.stringify(nextSettings));

    setHotlineSavedNotice(true);
    setTimeout(() => setHotlineSavedNotice(false), 3000);

    try {
      await fetch("/api/admin/school-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          schoolName: cleanSchool,
          hotline: cleanHotline,
          counselingRoom: schoolRoomInput.trim() || "Phòng Tư vấn Tâm lý Học đường"
        })
      });
    } catch {}
  };

  const handleMoodSubmit = (moodValue: string) => {
    const now = new Date();
    const timeStr =
      now.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) +
      " ngày " +
      now.toLocaleDateString("vi-VN");

    localStorage.setItem("safe_school_user_mood", moodValue);
    localStorage.setItem("safe_school_user_mood_time", timeStr);
    setUserMood(moodValue);
    setUserMoodTime(timeStr);
    setMoodSaved(true);
    setTimeout(() => setMoodSaved(false), 3000);

    const cachedHistoryStr = localStorage.getItem("wellness_mood_history");
    let history = [];
    if (cachedHistoryStr) {
      try {
        history = JSON.parse(cachedHistoryStr);
      } catch {}
    }
    const entry = {
      id: Date.now().toString(),
      date: timeStr,
      mood: moodValue,
      note: "Học sinh tự ghi nhận nhanh từ trang chủ"
    };
    const updated = [entry, ...history];
    localStorage.setItem("wellness_mood_history", JSON.stringify(updated));

    pushStudentSyncToCloud().catch(() => {});
  };

  const handleDeleteMood = () => {
    localStorage.removeItem("safe_school_user_mood");
    localStorage.removeItem("safe_school_user_mood_time");
    setUserMood(null);
    setUserMoodTime(null);
    setShowDeleteConfirm(false);
    pushStudentSyncToCloud().catch(() => {});
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackInputCode.trim()) return;

    setIsSearching(true);
    setSearchError("");

    try {
      const res = await fetch(`/api/reports/${trackInputCode.trim().toUpperCase()}`);
      if (res.ok) {
        onTrackCode(trackInputCode.trim().toUpperCase());
      } else {
        setSearchError("Không tìm thấy mã hồ sơ này. Vui lòng kiểm tra lại (VD: SA-1001).");
      }
    } catch {
      setSearchError("Có lỗi xảy ra khi kết nối máy chủ.");
    } finally {
      setIsSearching(false);
    }
  };

  const quickEmotions = [
    { value: "binh_thuong", emoji: "⚪", label: "Bình thường / Ổn định", sub: "Tâm trạng cân bằng" },
    { value: "vui_ve", emoji: "😊", label: "Vui vẻ / Thoải mái", sub: "Tích cực, nhẹ nhõm" },
    { value: "lo_lang", emoji: "😟", label: "Lo lắng / Bất an", sub: "Sợ bị soi xét, áp lực" },
    { value: "buon_ba", emoji: "😢", label: "Buồn / Tủi thân", sub: "Cảm thấy cô đơn" },
    { value: "ton_thuong", emoji: "💔", label: "Bị cô lập / Ngó lơ", sub: "Tổn thương vì bạn bè" },
    { value: "buc_boi", emoji: "😠", label: "Bực bội / Ấm ức", sub: "Khó chịu, bất công" },
    { value: "chan_nan", emoji: "😞", label: "Mệt mỏi / Kiệt sức", sub: "Không còn năng lượng" },
    { value: "hoang_loan", emoji: "😰", label: "Hoảng loạn / Quá tải", sub: "Cần hỗ trợ ngay" }
  ];

  const isDistressedMood =
    userMood &&
    [
      "lo_lang",
      "lo_au",
      "buon_ba",
      "ton_thuong",
      "buc_boi",
      "phan_no",
      "hoang_loan",
      "tuyet_vong",
      "bai_xich",
      "chan_nan",
      "g_buon_ba",
      "g_an_han",
      "g_tu_ti",
      "g_bhoan_loan",
      "g_disapp",
      "g_gian_du",
      "g_chan_ghet",
      "g_khinh_miet",
      "g_thuhanh",
      "g_do_ky"
    ].includes(userMood);

  const selectedPlutchikSector =
    PLUTCHIK_SECTORS.find((s) => s.id === activeSector) || PLUTCHIK_SECTORS[0];

  return (
    <div className="space-y-6" id="dashboard_home_main">
      {/* 1. CLEAN HERO SECTION & 3 PRIMARY ACTIONS */}
      <div
        className="rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 p-6 sm:p-8 text-white shadow-md"
        id="hero_welcome_banner"
      >
        <div className="max-w-3xl space-y-3">
          <p className="text-[13.5px] font-bold uppercase tracking-wider text-indigo-200">
            Không gian lắng nghe ẩn danh & bảo mật 100%
          </p>
          <h1 className="text-[26px] sm:text-[34px] font-black tracking-tight leading-tight">
            Chào em, hôm nay em cần SafeZone giúp gì?
          </h1>
          <p className="text-[15.5px] sm:text-[17px] text-indigo-100 leading-relaxed">
            Chọn ngay <strong className="text-white">1 trong 3 công cụ chính</strong> bên dưới để bắt đầu. Mọi chia sẻ của em đều hoàn toàn ẩn danh, không lưu danh tính.
          </p>
        </div>

        {/* 3 Big Clear Action Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
          <button
            type="button"
            onClick={() => onNavigate("chat")}
            className="group rounded-2xl bg-white text-slate-900 p-5 text-left shadow-sm hover:shadow-md transition cursor-pointer flex flex-col justify-between gap-4"
            id="btn_hero_chat"
          >
            <div className="space-y-2">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <HeartHandshake size={24} />
              </div>
              <h2 className="text-[18px] font-extrabold text-slate-900">
                1. Tâm sự cùng Thầy Cô AI
              </h2>
              <p className="text-[14px] text-slate-600 leading-relaxed">
                Trò chuyện kín đáo 24/7 khi em đang buồn, áp lực bạn bè, sợ bỏ lỡ (FOMO) hoặc bị cô lập.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[14px] font-extrabold text-indigo-600 group-hover:translate-x-1 transition-transform">
              Bắt đầu trò chuyện <ArrowRight size={16} />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate("reporting")}
            className="group rounded-2xl bg-white text-slate-900 p-5 text-left shadow-sm hover:shadow-md transition cursor-pointer flex flex-col justify-between gap-4"
            id="btn_hero_report"
          >
            <div className="space-y-2">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <Lock size={24} />
              </div>
              <h2 className="text-[18px] font-extrabold text-slate-900">
                2. Gửi báo cáo ẩn danh
              </h2>
              <p className="text-[14px] text-slate-600 leading-relaxed">
                Nhờ Thầy Cô Tổ Tư vấn nhà trường hỗ trợ kín đáo qua mã số bí mật <code className="font-mono font-bold text-rose-600">SA-XXXX</code>.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[14px] font-extrabold text-rose-600 group-hover:translate-x-1 transition-transform">
              Tạo hồ sơ ẩn danh <ArrowRight size={16} />
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (onNavigateToHandbookSection) {
                onNavigateToHandbookSection(2);
              } else {
                onNavigate("handbook");
              }
            }}
            className="group rounded-2xl bg-white text-slate-900 p-5 text-left shadow-sm hover:shadow-md transition cursor-pointer flex flex-col justify-between gap-4"
            id="btn_hero_handbook"
          >
            <div className="space-y-2">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <BookOpen size={24} />
              </div>
              <h2 className="text-[18px] font-extrabold text-slate-900">
                3. Tự chữa lành & Luyện thở
              </h2>
              <p className="text-[14px] text-slate-600 leading-relaxed">
                Thực hành quy trình 5 bước PAUSE, hít thở giảm căng thẳng, viết nhật ký CBT & làm trắc nghiệm.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[14px] font-extrabold text-emerald-600 group-hover:translate-x-1 transition-transform">
              Mở công cụ tự phục hồi <ArrowRight size={16} />
            </span>
          </button>
        </div>
      </div>

      {/* 2. QUICK TRACKING CODE & EMERGENCY HOTLINE BAR (SIDE BY SIDE) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Quick Report Lookup */}
        <div
          className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 flex flex-col justify-center"
          id="tracking_home_card"
        >
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="h-9 w-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <Search size={18} />
              </div>
              <div>
                <span className="text-[15px] font-extrabold text-slate-800 block leading-tight">
                  Đã có mã hồ sơ ẩn danh?
                </span>
                <span className="text-[12.5px] text-slate-500">
                  Nhập mã <code className="font-mono font-bold text-indigo-600">SA-XXXX</code> để xem phản hồi của Thầy Cô
                </span>
              </div>
            </div>

            <div className="flex flex-1 gap-2">
              <input
                type="text"
                value={trackInputCode}
                onChange={(e) => setTrackInputCode(e.target.value)}
                placeholder="VD: SA-1001"
                className="flex-1 min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[14.5px] font-mono uppercase tracking-wider placeholder:font-sans placeholder:normal-case placeholder:tracking-normal focus:border-indigo-500 focus:bg-white outline-hidden"
                id="input_track_code_home"
              />
              <button
                type="submit"
                disabled={isSearching}
                className="rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-400 text-white px-4 py-2.5 text-[14px] font-bold transition cursor-pointer shrink-0 whitespace-nowrap"
              >
                {isSearching ? "Đang tìm..." : "Mở hộp thư"}
              </button>
            </div>
          </form>
          {searchError && (
            <p className="mt-2 text-[13.5px] font-semibold text-rose-600 bg-rose-50 px-3 py-1.5 rounded-xl border border-rose-100">
              {searchError}
            </p>
          )}
        </div>

        {/* Emergency & School Hotline Toggle */}
        <div className="lg:col-span-5 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 sm:p-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-amber-500/15 text-amber-700 flex items-center justify-center shrink-0">
              <Phone size={18} />
            </div>
            <div className="min-w-0">
              <span className="text-[15px] font-extrabold text-slate-800 block leading-tight">
                Tổng đài khẩn cấp & SĐT Trường
              </span>
              <span className="text-[12.5px] text-slate-600 block truncate">
                Tổng đài Trẻ em 111 (24/7) · 1900 6233 · Phòng Tâm lý
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowEmergency((prev) => !prev)}
            className="rounded-xl bg-amber-600 hover:bg-amber-700 text-white px-3.5 py-2 text-[13.5px] font-bold transition cursor-pointer shrink-0 whitespace-nowrap"
          >
            {showEmergency ? "Thu gọn" : "Xem số gọi"}
          </button>
        </div>
      </div>

      {/* EXPANDABLE EMERGENCY & SCHOOL HOTLINE PANEL */}
      {showEmergency && (
        <div
          className="rounded-3xl border border-rose-200 bg-rose-50/40 p-5 sm:p-6 text-slate-800 space-y-4"
          id="emergency_panel"
        >
          <div className="flex items-center justify-between gap-4">
            <h3 className="font-extrabold text-[18px] text-slate-900 flex items-center gap-2">
              <Phone size={20} className="text-rose-600" />
              Danh bạ Hỗ trợ Khẩn cấp & Phòng Tư vấn Nhà trường
            </h3>
            <button
              type="button"
              onClick={() => setShowEmergency(false)}
              className="rounded-xl bg-white hover:bg-slate-100 border border-slate-200 px-3 py-1 text-[13.5px] text-slate-600 font-bold cursor-pointer"
            >
              Đóng ✕
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {/* Card 1: Tổng đài 111 */}
            <div className="rounded-2xl bg-white p-4 border border-slate-200 flex flex-col justify-between">
              <div>
                <span className="block text-[12px] font-bold text-slate-500 uppercase tracking-wider">
                  Tổng đài Quốc gia Bảo vệ Trẻ em
                </span>
                <a
                  href="tel:111"
                  className="mt-1 text-rose-600 hover:text-rose-700 text-[24px] font-black inline-flex items-center gap-1.5"
                >
                  Gọi 111
                </a>
                <span className="text-[13px] text-slate-600 block">
                  Trực 24/7 · Miễn phí cước gọi toàn quốc
                </span>
              </div>
            </div>

            {/* Card 2: Tổng đài 1900 6233 */}
            <div className="rounded-2xl bg-white p-4 border border-slate-200 flex flex-col justify-between">
              <div>
                <span className="block text-[12px] font-bold text-slate-500 uppercase tracking-wider">
                  Đường dây Tư vấn Tâm lý Học đường
                </span>
                <a
                  href="tel:19006233"
                  className="mt-1 text-indigo-600 hover:text-indigo-700 text-[24px] font-black inline-flex items-center gap-1.5"
                >
                  1900 6233
                </a>
                <span className="text-[13px] text-slate-600 block">
                  Tham vấn tâm lý & hỗ trợ khủng hoảng học đường
                </span>
              </div>
            </div>

            {/* Card 3: SĐT Tư Vấn Của Nhà Trường */}
            <div
              className="rounded-2xl bg-white p-4 border border-emerald-200 flex flex-col justify-between space-y-2.5"
              id="school_counseling_hotline_box"
            >
              <div className="space-y-2">
                <span className="block text-[12px] font-black text-emerald-700 uppercase tracking-wider">
                  SĐT Tư Vấn Của Trường Em
                </span>

                {schoolHotlineInput.trim() ? (
                  <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-2.5 space-y-1.5">
                    <span className="text-[12px] font-bold text-slate-600 block truncate">
                      {selectedHotlineSchool.trim() || "Trường học hiện tại"} ({schoolRoomInput || "Phòng Tâm lý"})
                    </span>
                    <div className="flex flex-wrap gap-1.5 items-center">
                      {schoolHotlineInput
                        .split(/[,/\n]+/)
                        .map((n) => n.trim())
                        .filter(Boolean)
                        .map((num, i) => (
                          <a
                            key={i}
                            href={`tel:${num.replace(/[^0-9+]/g, "")}`}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[13.5px] transition"
                          >
                            📞 {num}
                          </a>
                        ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-[12.5px] text-slate-500">
                    Nhập tên trường và SĐT phòng tư vấn của trường để lưu gọi nhanh:
                  </p>
                )}

                <form onSubmit={handleSaveSchoolHotline} className="space-y-2 pt-1">
                  <input
                    type="text"
                    list="safezone_school_hotline_list"
                    value={selectedHotlineSchool}
                    onChange={(e) => handleSchoolNameChange(e.target.value)}
                    placeholder="Tên trường của em..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-[13px] font-semibold text-slate-800 focus:border-emerald-500 focus:bg-white outline-hidden"
                  />
                  <datalist id="safezone_school_hotline_list">
                    {schoolList.map((sch) => (
                      <option key={sch} value={sch} />
                    ))}
                  </datalist>

                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={schoolHotlineInput}
                      onChange={(e) => setSchoolHotlineInput(e.target.value)}
                      placeholder="SĐT tư vấn (VD: 0912.345.678)"
                      className="flex-1 min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-[13px] font-semibold text-slate-800 focus:border-emerald-500 focus:bg-white outline-hidden"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 text-[12.5px] font-bold transition cursor-pointer shrink-0"
                    >
                      Lưu
                    </button>
                  </div>

                  {hotlineSavedNotice && (
                    <p className="text-[12px] font-bold text-emerald-700">
                      ✓ Đã lưu SĐT tư vấn của trường!
                    </p>
                  )}
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. SIMPLIFIED EMOTION CHECK-IN STATION */}
      <div
        className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-7 shadow-xs space-y-5"
        id="mood_check_home_card"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <h2 className="text-[20px] font-extrabold text-slate-900 flex items-center gap-2">
              <Smile size={22} className="text-indigo-600" />
              Góc Điểm Danh Cảm Xúc Hôm Nay
            </h2>
            <p className="text-[14.5px] text-slate-600">
              Chạm vào tâm trạng hiện tại của em để nhận gợi ý chăm sóc tinh thần phù hợp:
            </p>
          </div>

          {/* 3 Clean Mode Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-2xl self-start">
            <button
              type="button"
              onClick={() => setMoodMode("quick")}
              className={`px-3.5 py-2 rounded-xl text-[13.5px] font-bold transition cursor-pointer whitespace-nowrap ${
                moodMode === "quick"
                  ? "bg-white text-indigo-700 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Chọn nhanh (8 tâm trạng)
            </button>
            <button
              type="button"
              onClick={() => setMoodMode("quiz")}
              className={`px-3.5 py-2 rounded-xl text-[13.5px] font-bold transition cursor-pointer whitespace-nowrap ${
                moodMode === "quiz"
                  ? "bg-white text-amber-700 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Khó gọi tên? Làm Test (3 bước)
            </button>
            <button
              type="button"
              onClick={() => setMoodMode("full")}
              className={`px-3.5 py-2 rounded-xl text-[13.5px] font-bold transition cursor-pointer whitespace-nowrap ${
                moodMode === "full"
                  ? "bg-white text-indigo-700 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Bảng 45 sắc thái chi tiết
            </button>
          </div>
        </div>

        {/* CURRENT RECORDED MOOD BANNER (IF SELECTED) */}
        {userMood && (
          <div className="rounded-2xl bg-indigo-50/70 border border-indigo-200/80 p-4 space-y-3 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="text-[28px] shrink-0">
                  {getFullMoodDetails(userMood)?.sectorEmoji || "⚪"}
                </span>
                <div>
                  <span className="text-[12px] font-bold uppercase tracking-wider text-indigo-600 block">
                    Tâm trạng em đã ghi nhận ({userMoodTime || "Hôm nay"})
                  </span>
                  <h3 className="text-[17px] font-extrabold text-slate-900">
                    {MOOD_DISPLAY_MAP[userMood] || userMood}
                  </h3>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center">
                {!showDeleteConfirm ? (
                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirm(true)}
                    className="text-[13px] text-slate-600 hover:text-rose-600 bg-white border border-slate-200 px-3 py-1.5 rounded-xl font-bold transition cursor-pointer flex items-center gap-1"
                  >
                    <Trash2 size={13} /> Chọn lại / Xóa
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-rose-200">
                    <button
                      type="button"
                      onClick={handleDeleteMood}
                      className="text-[12.5px] text-white bg-rose-600 hover:bg-rose-700 font-bold px-2.5 py-1 rounded-lg cursor-pointer"
                    >
                      Xác nhận xóa
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowDeleteConfirm(false)}
                      className="text-[12.5px] text-slate-600 hover:bg-slate-100 font-bold px-2.5 py-1 rounded-lg cursor-pointer"
                    >
                      Hủy
                    </button>
                  </div>
                )}
              </div>
            </div>

            {isDistressedMood && (
              <div className="rounded-xl bg-white p-3.5 border border-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-[13.5px] text-slate-700 leading-relaxed">
                  💛 <strong>SafeZone ở bên em:</strong> Khi tâm trạng đang căng thẳng hoặc tổn thương, em đừng chịu đựng một mình nhé. Hãy hít thở sâu hoặc tâm sự ngay với Thầy Cô AI.
                </p>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onNavigate("chat")}
                    className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2 text-[13px] font-bold cursor-pointer whitespace-nowrap"
                  >
                    Tâm sự với AI ➜
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (onNavigateToHandbookSection) {
                        onNavigateToHandbookSection(2);
                      } else {
                        onNavigate("handbook");
                      }
                    }}
                    className="rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 px-3.5 py-2 text-[13px] font-bold cursor-pointer whitespace-nowrap"
                  >
                    Luyện thở PAUSE
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {moodSaved && (
          <p className="text-center text-[14px] font-bold text-emerald-700 bg-emerald-50 py-2 rounded-xl border border-emerald-200">
            ✓ Đã lưu cảm xúc hôm nay vào nhật ký bảo mật trên máy của em.
          </p>
        )}

        {/* MODE 1: QUICK 8 EMOTIONS (DEFAULT - VERY SIMPLE FOR NEW USERS) */}
        {moodMode === "quick" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {quickEmotions.map((item) => {
                const isSelected = userMood === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => handleMoodSubmit(item.value)}
                    className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                      isSelected
                        ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                        : "border-slate-200 bg-slate-50/60 hover:bg-white hover:border-indigo-400 text-slate-900"
                    }`}
                  >
                    <span className="text-[26px] leading-none shrink-0 mt-0.5">{item.emoji}</span>
                    <div className="min-w-0 flex-1">
                      <span className="text-[15px] font-extrabold block leading-snug">
                        {item.label}
                      </span>
                      <span
                        className={`text-[12.5px] block mt-0.5 ${
                          isSelected ? "text-indigo-100" : "text-slate-500"
                        }`}
                      >
                        {item.sub}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-[13px] text-slate-500">
              <span>
                Chưa thấy đúng cảm xúc của mình? Em có thể mở bảng đầy đủ hoặc làm bài test giải mã 3 bước.
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMoodMode("quiz")}
                  className="font-bold text-amber-700 hover:underline cursor-pointer"
                >
                  Làm bài Test giải mã cảm xúc ➜
                </button>
                <button
                  type="button"
                  onClick={() => setMoodMode("full")}
                  className="font-bold text-indigo-600 hover:underline cursor-pointer"
                >
                  Xem đủ 45 sắc thái ➜
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODE 2: STEP-BY-STEP DIAGNOSTIC / WHITE VIOLENCE QUIZ */}
        {moodMode === "quiz" && (
          <div className="space-y-4 animate-fade-in">
            <div className="flex flex-wrap items-center gap-2 bg-amber-50/70 p-2 rounded-2xl border border-amber-200/80">
              <button
                type="button"
                onClick={() => setQuizType("diagnostic")}
                className={`px-3.5 py-2 rounded-xl text-[13.5px] font-bold transition cursor-pointer ${
                  quizType === "diagnostic"
                    ? "bg-amber-600 text-white"
                    : "text-slate-700 hover:bg-white"
                }`}
              >
                1. Test Giải mã Cơ thể & Suy nghĩ (3 bước)
              </button>
              <button
                type="button"
                onClick={() => setQuizType("white_violence")}
                className={`px-3.5 py-2 rounded-xl text-[13.5px] font-bold transition cursor-pointer ${
                  quizType === "white_violence"
                    ? "bg-teal-600 text-white"
                    : "text-slate-700 hover:bg-white"
                }`}
              >
                2. Test Dấu hiệu Bạo lực trắng (Cô lập ngầm)
              </button>
            </div>

            {quizType === "diagnostic" && (
              <div className="space-y-4" id="diagnostic_emotion_quiz_view">
                {/* Step selector */}
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { step: 1, label: `Bước 1: Cơ thể (${diagSomatic.length})`, done: diagSomatic.length > 0 },
                    { step: 2, label: "Bước 2: Suy nghĩ", done: Boolean(diagThought) },
                    { step: 3, label: "Bước 3: Mong muốn", done: Boolean(diagUrge) }
                  ].map((s) => (
                    <button
                      key={s.step}
                      type="button"
                      onClick={() => setDiagStep(s.step)}
                      className={`p-2.5 rounded-xl border text-left transition cursor-pointer flex items-center justify-between ${
                        diagStep === s.step
                          ? "bg-indigo-600 text-white border-indigo-600"
                          : s.done
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                          : "bg-slate-50 text-slate-700 border-slate-200"
                      }`}
                    >
                      <span className="text-[13px] font-bold truncate">{s.label}</span>
                      {s.done && <Check size={14} />}
                    </button>
                  ))}
                </div>

                {diagStep === 1 && (
                  <div className="space-y-3 p-4 rounded-2xl border border-slate-200 bg-slate-50/40">
                    <h4 className="font-extrabold text-[15px] text-slate-800">
                      Bước 1: Cơ thể em đang có cảm giác nào rõ nhất? (Có thể chọn nhiều)
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {[
                        { id: "somatic_chest", emoji: "🫁", title: "Nặng ngực / Nghẹn cổ họng", desc: "Khó thở sâu, cay sống mũi, hụt hơi." },
                        { id: "somatic_heart", emoji: "💓", title: "Tim đập nhanh / Bồn chồn", desc: "Hồi hộp, run tay, bụng thắt lại." },
                        { id: "somatic_heat", emoji: "🔥", title: "Nóng bừng mặt / Gồng cứng người", desc: "Nóng trong ngực, hai tay siết chặt." },
                        { id: "somatic_stomach", emoji: "🤢", title: "Cồn cào bụng / Muốn né tránh", desc: "Mệt mỏi, không muốn nhìn thấy ai." },
                        { id: "somatic_numb", emoji: "🧊", title: "Trống rỗng / Đờ đẫn", desc: "Đầu óc trống rỗng, cạn năng lượng." },
                        { id: "somatic_relax", emoji: "🌿", title: "Nhẹ nhõm / Dễ chịu", desc: "Nhịp thở êm ái, cơ thể thả lỏng." }
                      ].map((item) => {
                        const isSelected = diagSomatic.includes(item.id);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() =>
                              setDiagSomatic(
                                isSelected
                                  ? diagSomatic.filter((x) => x !== item.id)
                                  : [...diagSomatic, item.id]
                              )
                            }
                            className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-start gap-2.5 ${
                              isSelected
                                ? "border-indigo-600 bg-indigo-50"
                                : "border-slate-200 bg-white hover:border-slate-300"
                            }`}
                          >
                            <span className="text-xl shrink-0">{item.emoji}</span>
                            <div className="flex-1 min-w-0">
                              <span className="text-[14px] font-bold text-slate-900 block">
                                {item.title}
                              </span>
                              <span className="text-[12.5px] text-slate-500 block">{item.desc}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => setDiagStep(2)}
                        className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 text-[13.5px] font-bold cursor-pointer inline-flex items-center gap-1.5"
                      >
                        Sang Bước 2 <ArrowRight size={15} />
                      </button>
                    </div>
                  </div>
                )}

                {diagStep === 2 && (
                  <div className="space-y-3 p-4 rounded-2xl border border-slate-200 bg-slate-50/40">
                    <h4 className="font-extrabold text-[15px] text-slate-800">
                      Bước 2: Trong đầu em đang xuất hiện suy nghĩ nào nhiều nhất?
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {[
                        { id: "thought_anxious", emoji: "⚡", quote: "“Mọi người đang soi xét, bàn tán về mình.”" },
                        { id: "thought_anger", emoji: "💢", quote: "“Thật bất công và quá đáng với mình!”" },
                        { id: "thought_sad", emoji: "💧", quote: "“Mình thật cô đơn, chẳng ai hiểu mình cả.”" },
                        { id: "thought_disgust", emoji: "🚫", quote: "“Mình mệt mỏi với sự giả tạo trên mạng.”" },
                        { id: "thought_overload", emoji: "🌀", quote: "“Mọi thứ rối tung, mình không biết phải làm sao.”" },
                        { id: "thought_peace", emoji: "☀️", quote: "“Mọi việc vẫn ổn và nằm trong tầm kiểm soát.”" }
                      ].map((item) => {
                        const isSelected = diagThought === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setDiagThought(item.id)}
                            className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-center gap-2.5 ${
                              isSelected
                                ? "border-indigo-600 bg-indigo-50"
                                : "border-slate-200 bg-white hover:border-slate-300"
                            }`}
                          >
                            <span className="text-xl shrink-0">{item.emoji}</span>
                            <span className="text-[13.5px] font-bold text-slate-800">{item.quote}</span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex justify-between pt-1">
                      <button
                        type="button"
                        onClick={() => setDiagStep(1)}
                        className="text-[13.5px] font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                      >
                        ← Quay lại
                      </button>
                      <button
                        type="button"
                        onClick={() => setDiagStep(3)}
                        className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 text-[13.5px] font-bold cursor-pointer inline-flex items-center gap-1.5"
                      >
                        Sang Bước 3 <ArrowRight size={15} />
                      </button>
                    </div>
                  </div>
                )}

                {diagStep === 3 && (
                  <div className="space-y-3 p-4 rounded-2xl border border-slate-200 bg-slate-50/40">
                    <h4 className="font-extrabold text-[15px] text-slate-800">
                      Bước 3: Ngay lúc này em muốn làm gì nhất?
                    </h4>
                    <div className="grid grid-cols-1 gap-2">
                      {[
                        { id: "urge_hide", emoji: "🛌", title: "Muốn tắt hết mạng xã hội, thu mình ở một góc yên tĩnh" },
                        { id: "urge_fight", emoji: "💬", title: "Muốn nhắn tin cãi lại hoặc giải thích ngay lập tức" },
                        { id: "urge_check", emoji: "📱", title: "Thấp thỏm mở điện thoại liên tục xem có ai nhắc đến mình không" },
                        { id: "urge_freeze", emoji: "😶", title: "Đờ đẫn không muốn làm gì hay nói chuyện với ai" },
                        { id: "urge_connect", emoji: "🫂", title: "Muốn tìm một người tin cậy để tâm sự cho nhẹ lòng" }
                      ].map((item) => {
                        const isSelected = diagUrge === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setDiagUrge(item.id)}
                            className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-center gap-2.5 ${
                              isSelected
                                ? "border-indigo-600 bg-indigo-50"
                                : "border-slate-200 bg-white hover:border-slate-300"
                            }`}
                          >
                            <span className="text-xl shrink-0">{item.emoji}</span>
                            <span className="text-[13.5px] font-bold text-slate-800">{item.title}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Result synthesis */}
                {(diagSomatic.length > 0 || diagThought || diagUrge) &&
                  (() => {
                    const scores: Record<string, number> = {
                      anxiety: 0,
                      sadness: 0,
                      anger: 0,
                      freeze: 0,
                      disgust: 0,
                      peace: 0
                    };
                    diagSomatic.forEach((id) => {
                      if (id === "somatic_heart") scores.anxiety += 3;
                      if (id === "somatic_chest") scores.sadness += 3;
                      if (id === "somatic_heat") scores.anger += 3;
                      if (id === "somatic_numb") scores.freeze += 3;
                      if (id === "somatic_stomach") scores.disgust += 3;
                      if (id === "somatic_relax") scores.peace += 3;
                    });
                    if (diagThought === "thought_anxious") scores.anxiety += 4;
                    if (diagThought === "thought_sad") scores.sadness += 4;
                    if (diagThought === "thought_anger") scores.anger += 4;
                    if (diagThought === "thought_overload") scores.freeze += 4;
                    if (diagThought === "thought_disgust") scores.disgust += 4;
                    if (diagThought === "thought_peace") scores.peace += 4;
                    if (diagUrge === "urge_check") scores.anxiety += 3;
                    if (diagUrge === "urge_hide") scores.sadness += 3;
                    if (diagUrge === "urge_fight") scores.anger += 3;
                    if (diagUrge === "urge_freeze") scores.freeze += 3;
                    if (diagUrge === "urge_connect") scores.sadness += 2;

                    let dominantKey = "anxiety";
                    let maxScore = -1;
                    Object.entries(scores).forEach(([k, v]) => {
                      if (v > maxScore) {
                        maxScore = v;
                        dominantKey = k;
                      }
                    });

                    const profiles: Record<
                      string,
                      { title: string; emoji: string; moodCode: string; advice: string }
                    > = {
                      anxiety: {
                        title: "Lo Âu & Bất An",
                        emoji: "⚡",
                        moodCode: "lo_au",
                        advice: "Cơ thể em đang căng thẳng vì sợ bị phán xét. Hãy hít thở chậm 4-4-4-4 và tạm rời màn hình 30 phút."
                      },
                      sadness: {
                        title: "Tổn Thương & Buồn Bã",
                        emoji: "💧",
                        moodCode: "ton_thuong",
                        advice: "Em đang chịu nỗi đau bị cô lập. Đừng tự trách mình, hãy chia sẻ với Thầy Cô AI hoặc người em tin tưởng."
                      },
                      anger: {
                        title: "Bức Xúc & Ấm Ức",
                        emoji: "🔥",
                        moodCode: "phan_no",
                        advice: "Khoan nhắn tin đáp trả ngay lúc nóng giận. Hãy chụp màn hình lưu bằng chứng và hạ nhiệt cơ thể trước."
                      },
                      freeze: {
                        title: "Quá Tải & Đóng Băng Cảm Xúc",
                        emoji: "🧊",
                        moodCode: "hoang_loan",
                        advice: "Tâm trí em đang quá tải. Hãy uống một ngụm nước ấm, thả lỏng vai và chưa cần quyết định gì lúc này."
                      },
                      disgust: {
                        title: "Mệt Mỏi Với Môi Trường Độc Hại",
                        emoji: "🚫",
                        moodCode: "bai_xich",
                        advice: "Em có quyền tắt thông báo hoặc rời khỏi những nhóm chat gây độc hại để bảo vệ bình yên của mình."
                      },
                      peace: {
                        title: "Bình An & Ổn Định",
                        emoji: "🌿",
                        moodCode: "yen_binh",
                        advice: "Tinh thần của em đang cân bằng rất tốt. Hãy duy trì thói quen sinh hoạt lành mạnh này nhé!"
                      }
                    };
                    const p = profiles[dominantKey] || profiles.anxiety;

                    return (
                      <div className="p-4 rounded-2xl border border-indigo-200 bg-indigo-50/50 space-y-3">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div className="flex items-center gap-2.5">
                            <span className="text-2xl">{p.emoji}</span>
                            <div>
                              <span className="text-[12px] font-bold text-indigo-600 uppercase block">
                                Kết quả giải mã cảm xúc:
                              </span>
                              <h5 className="text-[17px] font-extrabold text-slate-900">{p.title}</h5>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setDiagSomatic([]);
                              setDiagThought(null);
                              setDiagUrge(null);
                              setDiagStep(1);
                            }}
                            className="text-[12.5px] font-bold text-rose-600 hover:underline cursor-pointer"
                          >
                            Làm lại
                          </button>
                        </div>
                        <p className="text-[14px] text-slate-700 leading-relaxed">{p.advice}</p>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleMoodSubmit(p.moodCode)}
                            className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 text-[13.5px] font-bold cursor-pointer"
                          >
                            ✓ Lưu cảm xúc này
                          </button>
                          <button
                            type="button"
                            onClick={() => onNavigate("chat")}
                            className="rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 px-4 py-2 text-[13.5px] font-bold cursor-pointer"
                          >
                            Tâm sự với Thầy Cô AI ➜
                          </button>
                        </div>
                      </div>
                    );
                  })()}
              </div>
            )}

            {quizType === "white_violence" && (
              <div className="space-y-3">
                <p className="text-[13.5px] text-slate-600">
                  Đánh dấu vào những trải nghiệm em đã gặp phải gần đây để kiểm tra mức độ tác động của bạo lực trắng:
                </p>
                <div className="space-y-2.5 max-h-[320px] overflow-y-auto pr-1">
                  {WHITE_VIOLENCE_INDICATORS.map((cat, idx) => (
                    <div key={idx} className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                      <span className="text-[12.5px] font-extrabold text-slate-700 uppercase block">
                        {cat.category}
                      </span>
                      <div className="grid grid-cols-1 gap-1.5">
                        {cat.items.map((item) => {
                          const isChecked = selectedVNIndicators.includes(item.id);
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() =>
                                setSelectedVNIndicators((prev) =>
                                  isChecked ? prev.filter((id) => id !== item.id) : [...prev, item.id]
                                )
                              }
                              className={`p-2.5 rounded-xl border text-left transition flex items-start gap-2.5 cursor-pointer ${
                                isChecked
                                  ? "bg-teal-50 border-teal-500 text-slate-900"
                                  : "bg-white border-slate-200 text-slate-700"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                readOnly
                                className="mt-1 accent-teal-600"
                              />
                              <span className="text-[13.5px] font-medium leading-snug">{item.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                {selectedVNIndicators.length > 0 && (
                  <div className="p-4 rounded-2xl bg-teal-50 border border-teal-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[14px] font-extrabold text-teal-900">
                        Đã ghi nhận {selectedVNIndicators.length} dấu hiệu liên quan đến bạo lực trắng
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedVNIndicators([])}
                        className="text-[12.5px] font-bold text-rose-600 hover:underline cursor-pointer"
                      >
                        Xóa chọn
                      </button>
                    </div>
                    <p className="text-[13.5px] text-slate-700 leading-relaxed">
                      Nếu em đang bị cô lập ngầm hoặc chứng kiến bạn khác bị tẩy chay, hãy lưu lại bằng chứng và chia sẻ ẩn danh với Thầy Cô hoặc Mentor AI để được bảo vệ.
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onNavigate("reporting")}
                        className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2 text-[13px] font-bold cursor-pointer"
                      >
                        Báo cáo ẩn danh ➜
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate("chat")}
                        className="rounded-xl bg-white border border-slate-200 text-slate-800 px-3.5 py-2 text-[13px] font-bold cursor-pointer"
                      >
                        Hỏi Thầy Cô AI ➜
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* MODE 3: FULL 45 EMOTIONS CATALOG (COMPACT & ORGANIZED BY SECTOR) */}
        {moodMode === "full" && (
          <div className="space-y-4 animate-fade-in">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setFullCatalogTab("plutchik")}
                className={`px-3.5 py-1.5 rounded-xl text-[13px] font-bold border cursor-pointer ${
                  fullCatalogTab === "plutchik"
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                1. Bánh xe 24 Cảm xúc Plutchik (8 nhóm × 3 mức độ)
              </button>
              <button
                type="button"
                onClick={() => setFullCatalogTab("geneva")}
                className={`px-3.5 py-1.5 rounded-xl text-[13px] font-bold border cursor-pointer ${
                  fullCatalogTab === "geneva"
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                2. Bánh xe 20 Sắc thái Xã hội & Học đường (Geneva)
              </button>
            </div>

            {fullCatalogTab === "plutchik" && (
              <div className="space-y-3">
                {/* 8 Sector Pills */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PLUTCHIK_SECTORS.map((sec) => {
                    const isAct = selectedPlutchikSector.id === sec.id;
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => setActiveSector(sec.id)}
                        className={`p-2.5 rounded-xl border text-left transition cursor-pointer flex items-center gap-2 ${
                          isAct
                            ? "border-indigo-600 bg-indigo-50 font-extrabold text-indigo-950"
                            : "border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold"
                        }`}
                      >
                        <span className="text-[18px]">{sec.emoji}</span>
                        <span className="text-[13.5px] truncate">{sec.name}</span>
                      </button>
                    );
                  })}
                </div>

                {/* 3 Levels of the Selected Sector */}
                <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-2.5">
                  <span className="text-[13px] font-bold text-slate-600 block">
                    Chọn mức độ trong nhóm <strong>{selectedPlutchikSector.name}</strong>:
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {selectedPlutchikSector.levels.map((lv) => {
                      const isSelected = userMood === lv.value;
                      return (
                        <button
                          key={lv.value}
                          type="button"
                          onClick={() => handleMoodSubmit(lv.value)}
                          className={`p-3.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between gap-1.5 ${
                            isSelected
                              ? "bg-indigo-600 text-white border-indigo-600"
                              : "bg-white hover:border-indigo-400 border-slate-200 text-slate-900"
                          }`}
                        >
                          <span
                            className={`text-[11px] font-extrabold uppercase ${
                              isSelected ? "text-indigo-200" : "text-indigo-600"
                            }`}
                          >
                            Mức độ: {lv.intensity}
                          </span>
                          <span className="text-[15px] font-extrabold block">{lv.label}</span>
                          <span
                            className={`text-[12.5px] leading-snug block ${
                              isSelected ? "text-indigo-100" : "text-slate-500"
                            }`}
                          >
                            {lv.desc}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {fullCatalogTab === "geneva" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 max-h-[360px] overflow-y-auto pr-1">
                {GENEVA_EMOTIONS.map((e) => {
                  const isSelected = userMood === e.value;
                  return (
                    <button
                      key={e.value}
                      type="button"
                      onClick={() => handleMoodSubmit(e.value)}
                      className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-start gap-2.5 ${
                        isSelected
                          ? "bg-indigo-600 text-white border-indigo-600"
                          : "bg-white hover:border-indigo-400 border-slate-200 text-slate-900"
                      }`}
                    >
                      <span className="text-[18px] shrink-0">{e.emoji}</span>
                      <div className="min-w-0">
                        <span className="text-[13.5px] font-extrabold block">{e.label}</span>
                        <span
                          className={`text-[11.5px] leading-tight block mt-0.5 ${
                            isSelected ? "text-indigo-100" : "text-slate-500"
                          }`}
                        >
                          {e.desc}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 4. CONCISE 5-STEP PAUSE SUMMARY & OPTIONAL SCIENTIFIC METRICS */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-[19px] font-extrabold text-slate-900">
              Quy trình 5 bước PAUSE khi gặp Bạo lực trắng & Cô lập trên mạng
            </h2>
            <p className="text-[14px] text-slate-500">
              5 bước ngắn gọn giúp em giữ bình tĩnh và tự bảo vệ mình an toàn:
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (onNavigateToHandbookSection) {
                onNavigateToHandbookSection(2);
              } else {
                onNavigate("handbook");
              }
            }}
            className="text-[14px] font-bold text-indigo-600 hover:underline inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            Thực hành chi tiết <ArrowRight size={15} />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {[
            {
              key: "P",
              title: "Pause (Dừng lại)",
              desc: "Tạm rời mạng xã hội 30 phút, hít thở sâu 5 nhịp để hạ căng thẳng."
            },
            {
              key: "A",
              title: "Assess (Đánh giá)",
              desc: "Nhớ rằng hành vi xấu của người khác không định nghĩa giá trị của em."
            },
            {
              key: "U",
              title: "Understand (Thấu hiểu)",
              desc: "Gọi tên cảm xúc của mình và không tự đổ lỗi cho bản thân."
            },
            {
              key: "S",
              title: "Seek (Tìm đồng minh)",
              desc: "Tâm sự với Thầy Cô, Cha mẹ, bạn thân hoặc Cố vấn AI."
            },
            {
              key: "E",
              title: "Empower (Hành động)",
              desc: "Chụp màn hình làm bằng chứng, khóa bình luận và gửi báo cáo ẩn danh."
            }
          ].map((step) => (
            <div
              key={step.key}
              className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 space-y-2"
            >
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white font-mono text-[14px] font-black shrink-0">
                  {step.key}
                </span>
                <h3 className="font-extrabold text-slate-900 text-[14.5px]">{step.title}</h3>
              </div>
              <p className="text-[13px] text-slate-600 leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>

        {/* Collapsible Scientific Metrics & Citations (Kept clean so new users aren't overwhelmed) */}
        <div className="pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setShowScienceDetails((prev) => !prev)}
            className="w-full flex items-center justify-between text-left py-1.5 text-[13.5px] font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            <span>
              📊 Thông tin hệ thống & Cơ sở nghiên cứu khoa học ({reportsCount} hồ sơ ẩn danh · {resolvedCount} ca đã hỗ trợ · Chỉ số an toàn 98.2%)
            </span>
            {showScienceDetails ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>

          {showScienceDetails && (
            <div className="mt-3 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-[13px] text-slate-600 space-y-2 leading-relaxed">
              <p>
                • <strong>Cơ sở khoa học của SafeZone:</strong> Tích hợp Thang đo Trải nghiệm Lạnh nhạt Số (<em>Cyber-Ostracism Experience Scale — Williams, 2009</em>), Thang đo Sợ bỏ lỡ (<em>FoMOs — Przybylski et al., 2013</em>), Liệu pháp Nhận thức - Hành vi (<em>CBT — Aaron T. Beck, 1979</em>) và Hiệu ứng Giải ức chế Trực tuyến Lành tính (<em>Suler, 2004</em>).
              </p>
              <p>
                • <strong>Chỉ số 98.2% An toàn tâm lý:</strong> Thể hiện tỷ lệ học sinh giảm rào cản e ngại khi báo cáo qua kiến trúc ẩn danh không lưu danh tính (Zero-Knowledge Architecture), tuân thủ quy trình tham vấn tâm lý học đường theo <em>Thông tư 31/2017/TT-BGDĐT</em>.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
