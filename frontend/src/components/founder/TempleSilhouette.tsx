'use client';

import React, { useId } from 'react';

/**
 * Faint engraved temple group, partly fading out:
 * - Position: x 1590 to 1774, y 640 to 810 (viewBox="1590 640 184 170").
 * - Tall shikhara at x~1745 (finial top y~640).
 * - Mid shikhara at x~1685 (top y~660).
 * - Small domed pavilion at x~1625 (top y~740).
 * - Long boundary wall along the base at y~800 with arched openings.
 * - Rounded trees and low hills at the left of the base (x~1590 to 1630).
 * - Shape details: 3-4 tapering tiers with horizontal bands, arched niches, amalaka disc, pointed kalasha finial.
 * - Look: pencil/engraving style in #EBC8A3 at 50% opacity, fading with a mask to the left and bottom.
 */
export const TempleSilhouette: React.FC<{ className?: string }> = ({ className = '' }) => {
  const id = useId().replace(/:/g, '');

  return (
    <svg
      viewBox="1590 640 184 170"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`select-none pointer-events-none overflow-visible ${className}`}
      aria-hidden="true"
    >
      <defs>
        {/* Mask fading smoothly to the left and bottom */}
        <linearGradient id={`${id}-temple-fade`} x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="50%" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="78%" stopColor="#ffffff" stopOpacity="0.40" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </linearGradient>
        <mask id={`${id}-mask`}>
          <rect x="1590" y="640" width="184" height="170" fill={`url(#${id}-temple-fade)`} />
        </mask>
      </defs>

      <g mask={`url(#${id}-mask)`} stroke="#EBC8A3" strokeOpacity="0.50">
        {/* ================= 1. TALL SHIKHARA (x~1745, top y~640) ================= */}
        {/* Pointed Kalasha Finial (y: 640-650) */}
        <line x1="1745" y1="640" x2="1745" y2="646" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M 1743.5 647.5 C 1743.5 645.5, 1746.5 645.5, 1746.5 647.5 C 1746.5 649.5, 1743.5 649.5, 1743.5 647.5 Z" strokeWidth="1.1" />

        {/* Ribbed Amalaka Disc (y: 650-655) */}
        <ellipse cx="1745" cy="652.5" rx="8" ry="3" strokeWidth="1.2" />
        <line x1="1741" y1="650.5" x2="1741" y2="654.5" strokeWidth="0.8" />
        <line x1="1745" y1="649.5" x2="1745" y2="655.5" strokeWidth="0.8" />
        <line x1="1749" y1="650.5" x2="1749" y2="654.5" strokeWidth="0.8" />

        {/* Tier 1 (Top, y: 655-682) */}
        <polygon points="1738,655 1752,655 1756,682 1734,682" strokeWidth="1.2" />
        <line x1="1736" y1="664" x2="1754" y2="664" strokeWidth="0.8" />
        <line x1="1735" y1="673" x2="1755" y2="673" strokeWidth="0.8" />
        {/* Arched niche */}
        <path d="M 1742.5 678 L 1742.5 672 C 1742.5 669, 1747.5 669, 1747.5 672 L 1747.5 678 Z" strokeWidth="0.9" />
        {/* Fine pencil hatching */}
        <line x1="1738" y1="658" x2="1742" y2="663" strokeWidth="0.65" opacity="0.7" />
        <line x1="1748" y1="658" x2="1752" y2="663" strokeWidth="0.65" opacity="0.7" />

        {/* Tier 2 (Mid-high, y: 682-716) */}
        <polygon points="1733,682 1757,682 1761,716 1729,716" strokeWidth="1.2" />
        <line x1="1731" y1="693" x2="1759" y2="693" strokeWidth="0.8" />
        <line x1="1730" y1="705" x2="1760" y2="705" strokeWidth="0.8" />
        {/* Arched niche */}
        <path d="M 1741.5 712 L 1741.5 702 C 1741.5 698, 1748.5 698, 1748.5 702 L 1748.5 712 Z" strokeWidth="1" />
        {/* Fine pencil hatching */}
        <line x1="1733" y1="685" x2="1738" y2="692" strokeWidth="0.65" opacity="0.7" />
        <line x1="1752" y1="685" x2="1757" y2="692" strokeWidth="0.65" opacity="0.7" />

        {/* Tier 3 (Mid-low, y: 716-754) */}
        <polygon points="1728,716 1762,716 1765,754 1725,754" strokeWidth="1.2" />
        <line x1="1727" y1="728" x2="1763" y2="728" strokeWidth="0.8" />
        <line x1="1726" y1="741" x2="1764" y2="741" strokeWidth="0.8" />
        {/* Arched niche */}
        <path d="M 1740.5 748 L 1740.5 735 C 1740.5 730, 1749.5 730, 1749.5 735 L 1749.5 748 Z" strokeWidth="1" />

        {/* Tier 4 (Base Sanctum / Garbhagriha, y: 754-802) */}
        <rect x="1723" y="754" width="44" height="48" strokeWidth="1.2" />
        <line x1="1721" y1="760" x2="1769" y2="760" strokeWidth="0.9" />
        <line x1="1720" y1="767" x2="1770" y2="767" strokeWidth="0.8" />
        <line x1="1718" y1="795" x2="1772" y2="795" strokeWidth="1" />
        {/* Central grand arched sanctum doorway */}
        <path d="M 1739 802 L 1739 778 C 1739 772, 1751 772, 1751 778 L 1751 802 Z" strokeWidth="1.1" />
        {/* Hatching in doorway depth */}
        <line x1="1742" y1="782" x2="1748" y2="788" strokeWidth="0.65" opacity="0.7" />
        <line x1="1742" y1="790" x2="1748" y2="796" strokeWidth="0.65" opacity="0.7" />

        {/* ================= 2. MID SHIKHARA (x~1685, top y~660) ================= */}
        {/* Pointed Kalasha Finial (y: 660-669) */}
        <line x1="1685" y1="660" x2="1685" y2="665" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M 1683.5 666.5 C 1683.5 664.5, 1686.5 664.5, 1686.5 666.5 C 1686.5 668.5, 1683.5 668.5, 1683.5 666.5 Z" strokeWidth="1.1" />

        {/* Ribbed Amalaka Disc (y: 669-674) */}
        <ellipse cx="1685" cy="671" rx="7" ry="2.8" strokeWidth="1.2" />
        <line x1="1681" y1="669" x2="1681" y2="673" strokeWidth="0.8" />
        <line x1="1685" y1="668" x2="1685" y2="674" strokeWidth="0.8" />
        <line x1="1689" y1="669" x2="1689" y2="673" strokeWidth="0.8" />

        {/* Tier 1 (Top, y: 674-699) */}
        <polygon points="1679,674 1691,674 1695,699 1675,699" strokeWidth="1.2" />
        <line x1="1677" y1="682" x2="1693" y2="682" strokeWidth="0.8" />
        <line x1="1676" y1="691" x2="1694" y2="691" strokeWidth="0.8" />
        <path d="M 1682.5 695 L 1682.5 688 C 1682.5 685, 1687.5 685, 1687.5 688 L 1687.5 695 Z" strokeWidth="0.9" />

        {/* Tier 2 (Mid, y: 699-732) */}
        <polygon points="1674,699 1696,699 1700,732 1670,732" strokeWidth="1.2" />
        <line x1="1672" y1="710" x2="1698" y2="710" strokeWidth="0.8" />
        <line x1="1671" y1="721" x2="1699" y2="721" strokeWidth="0.8" />
        <path d="M 1681.5 726 L 1681.5 717 C 1681.5 713, 1688.5 713, 1688.5 717 L 1688.5 726 Z" strokeWidth="1" />

        {/* Tier 3 (Lower / Sanctum, y: 732-802) */}
        <polygon points="1669,732 1701,732 1704,766 1666,766" strokeWidth="1.2" />
        <line x1="1668" y1="744" x2="1702" y2="744" strokeWidth="0.8" />
        <line x1="1667" y1="755" x2="1703" y2="755" strokeWidth="0.8" />

        <rect x="1665" y="766" width="40" height="36" strokeWidth="1.2" />
        <line x1="1663" y1="772" x2="1707" y2="772" strokeWidth="0.8" />
        <line x1="1662" y1="795" x2="1708" y2="795" strokeWidth="1" />
        {/* Arched doorway */}
        <path d="M 1680 802 L 1680 782 C 1680 776, 1690 776, 1690 782 L 1690 802 Z" strokeWidth="1.1" />

        {/* ================= 3. SMALL DOMED PAVILION (x~1625, top y~740) ================= */}
        {/* Finial (y: 740-745) */}
        <line x1="1625" y1="740" x2="1625" y2="744" strokeWidth="1.1" strokeLinecap="round" />
        <circle cx="1625" cy="745" r="1.5" strokeWidth="0.9" />

        {/* Curved Chhatri Dome (y: 746-759) */}
        <path
          d="M 1613 759 C 1613 748, 1621 746, 1625 746 C 1629 746, 1637 748, 1637 759 Z"
          strokeWidth="1.2"
        />
        <line x1="1620" y1="751" x2="1620" y2="759" strokeWidth="0.75" opacity="0.7" />
        <line x1="1625" y1="748" x2="1625" y2="759" strokeWidth="0.75" opacity="0.7" />
        <line x1="1630" y1="751" x2="1630" y2="759" strokeWidth="0.75" opacity="0.7" />

        {/* Projecting Chhajja Eaves (y: 759-762) */}
        <polygon points="1610,762 1640,762 1638,760 1612,760" strokeWidth="1.1" />

        {/* Slender Pillars & Arches (y: 762-802) */}
        {/* 4 Pillars */}
        <line x1="1614" y1="762" x2="1614" y2="802" strokeWidth="1.2" />
        <line x1="1621" y1="762" x2="1621" y2="802" strokeWidth="1" />
        <line x1="1629" y1="762" x2="1629" y2="802" strokeWidth="1" />
        <line x1="1636" y1="762" x2="1636" y2="802" strokeWidth="1.2" />
        {/* Cusped arched openings between pillars */}
        <path d="M 1614 774 C 1614 766, 1621 766, 1621 774" strokeWidth="0.9" />
        <path d="M 1621 773 C 1621 765, 1629 765, 1629 773" strokeWidth="0.9" />
        <path d="M 1629 774 C 1629 766, 1636 766, 1636 774" strokeWidth="0.9" />
        {/* Plinth */}
        <rect x="1611" y="798" width="28" height="4" strokeWidth="1" />

        {/* ================= 4. LONG BOUNDARY WALL ALONG BASE (y~800) WITH ARCHED OPENINGS ================= */}
        {/* Wall Top Coping & Parapet */}
        <line x1="1610" y1="792" x2="1774" y2="792" strokeWidth="1.1" />
        <line x1="1610" y1="795" x2="1774" y2="795" strokeWidth="0.8" />
        {/* Ground plinth line */}
        <line x1="1590" y1="804" x2="1774" y2="804" strokeWidth="1.2" />

        {/* Series of small arched wall openings */}
        <path d="M 1642 804 L 1642 798 C 1642 795, 1647 795, 1647 798 L 1647 804" strokeWidth="0.85" />
        <path d="M 1653 804 L 1653 798 C 1653 795, 1658 795, 1658 798 L 1658 804" strokeWidth="0.85" />
        <path d="M 1711 804 L 1711 798 C 1711 795, 1716 795, 1716 798 L 1716 804" strokeWidth="0.85" />
        <path d="M 1719 804 L 1719 798 C 1719 795, 1724 795, 1724 798 L 1724 804" strokeWidth="0.85" />
        <path d="M 1770 804 L 1770 798 C 1770 795, 1774 795, 1774 798 L 1774 804" strokeWidth="0.85" />

        {/* ================= 5. ROUNDED TREES & LOW HILLS AT LEFT BASE (x~1590 to 1630) ================= */}
        {/* Low undulating hills */}
        <path
          d="M 1590 804 C 1598 798, 1608 795, 1618 798 C 1625 800, 1632 804, 1638 804"
          strokeWidth="1.1"
        />
        <path
          d="M 1590 807 C 1602 801, 1614 802, 1628 807"
          strokeWidth="0.8"
          strokeDasharray="2 3"
        />

        {/* Tree 1: Leftmost rounded tree (x~1598, foliage y: 771-787) */}
        <line x1="1598" y1="787" x2="1598" y2="800" strokeWidth="1.1" strokeLinecap="round" />
        <path
          d="M 1593 787 C 1589 783, 1591 776, 1595 773 C 1598 769, 1604 770, 1606 775 C 1610 777, 1609 784, 1604 787 Z"
          strokeWidth="1.1"
        />
        {/* Fine pencil foliage hatching */}
        <path d="M 1595 778 C 1598 777, 1602 778, 1603 782" strokeWidth="0.65" opacity="0.7" />

        {/* Tree 2: Secondary rounded tree (x~1609, foliage y: 777-792) */}
        <line x1="1609" y1="792" x2="1609" y2="802" strokeWidth="1.1" strokeLinecap="round" />
        <path
          d="M 1605 792 C 1602 788, 1603 782, 1607 779 C 1610 775, 1616 776, 1618 780 C 1621 783, 1620 789, 1615 792 Z"
          strokeWidth="1.1"
        />
        {/* Fine pencil foliage hatching */}
        <path d="M 1607 784 C 1610 783, 1613 784, 1615 787" strokeWidth="0.65" opacity="0.7" />
      </g>
    </svg>
  );
};
