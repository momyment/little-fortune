import { FortuneHeader } from "../components/FortuneHeader";
import { HiddenCookie } from "../components/HiddenCookie";
import TarotReader from "../components/TarotReader";
import "../cookie.css";
import "../tarot.css";

/**
 * 오늘의 타로 운세 페이지 (/tarot/).
 */
export default function TarotPage() {
  return (
    <>
      <FortuneHeader active="tarot" />
      <div className="fortune-credit">
        <span className="source">
          <span className="spark">✦</span> 메이저 아르카나 22장 원카드
        </span>
      </div>
      <TarotReader />
      <HiddenCookie piece="horoscope" />
      <HiddenCookie piece="footer" />
    </>
  );
}
