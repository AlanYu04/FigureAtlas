// Original layered artwork. Only these fixed shapes can reach the template converter.
(() => {
  'use strict';
  const shapes={
  'atlas-query':`
    <path d="M 43 29 L 84 29 Q 96 29 96 41 L 96 94 L 77 80 L 44 80 Q 32 80 32 68 L 32 39 Q 32 29 43 29 Z" fill="#8ABEAD" stroke="#075F5B" stroke-width="4"/>
    <path d="M 53 68 L 82 68 M 79 55 L 82 55" fill="none" stroke="#075F5B" stroke-width="5"/>
    <path d="M 16 11 L 62 11 Q 74 11 74 23 L 74 49 Q 74 59 63 59 L 32 59 L 9 75 L 12 57 Q 4 53 4 45 L 4 23 Q 4 11 16 11 Z" fill="#075F5B" stroke="#182E32" stroke-width="4"/>
    <path d="M 13 28 L 13 23 Q 13 19 20 19 L 31 19" fill="none" stroke="#8ABEAD" stroke-width="3.8"/>
    <path d="M 30 29 C 31 16 53 18 49 30 Q 48 33 43 35 Q 39 36 39 40" fill="none" stroke="#FFFFFF" stroke-width="5.6"/>
    <ellipse cx="39" cy="50" rx="3.4" ry="3.4" fill="#FFFFFF"/>`,
  'atlas-retrieve':`
    <path d="M 17 20 L 17 5 L 74 5 L 85 16 L 85 64 L 15 64 Z" fill="#78ACD1" stroke="#26558A" stroke-width="3.3"/>
    <path d="M 5 19 L 60 19 L 74 32 L 74 86 L 5 86 Z" fill="#FFFDF8" stroke="#182E32" stroke-width="3.5"/>
    <path d="M 16 31 L 40 31 M 16 42 L 51 42 M 16 54 L 58 54 M 16 66 L 49 66 M 16 76 L 36 76" fill="none" stroke="#26558A" stroke-width="4"/>
    <path d="M 65 71 L 75 61 L 94 82 Q 101 89 95 94 Q 90 99 84 93 Z" fill="#F3B64A" stroke="#182E32" stroke-width="4"/>
    <path d="M 77 78 L 82 73" fill="none" stroke="#995212" stroke-width="3"/>
    <ellipse cx="54" cy="50" rx="27" ry="27" fill="#26558A" stroke="#182E32" stroke-width="4"/>
    <ellipse cx="54" cy="50" rx="20" ry="20" fill="#D9EEFB" stroke="#182E32" stroke-width="2.8"/>
    <path d="M 42 44 Q 46 36 56 37" fill="none" stroke="#FFFFFF" stroke-width="4.5"/>
    <path d="M 42 53 L 64 53 M 44 61 L 55 61" fill="none" stroke="#26558A" stroke-width="4"/>`,
  'atlas-rerank':`
    <path d="M 42 19 L 49 4 L 56 19 L 54 80 L 45 80 Z" fill="#F3B64A" stroke="#AD4523" stroke-width="3.8"/>
    <path d="M 28 91 L 34 82 L 42 82 L 45 75 L 54 75 L 57 82 L 66 82 L 72 91 Z" fill="#F37A47" stroke="#182E32" stroke-width="3.5"/>
    <path d="M 18 28 L 81 16" fill="none" stroke="#182E32" stroke-width="9"/>
    <path d="M 18 27 L 81 15" fill="none" stroke="#F37A47" stroke-width="4.5"/>
    <path d="M 4 65 L 18 28 L 33 65 M 66 52 L 81 16 L 96 52" fill="none" stroke="#182E32" stroke-width="3.5"/>
    <path d="M 3 63 L 34 63 Q 31 79 18 79 Q 5 79 3 63 Z" fill="#F3B64A" stroke="#AD4523" stroke-width="4"/>
    <path d="M 65 51 L 97 51 Q 95 67 81 67 Q 68 67 65 51 Z" fill="#F3B64A" stroke="#AD4523" stroke-width="4"/>
    <path d="M 11 68 L 22 68 M 73 56 L 83 56" fill="none" stroke="#FFE1AF" stroke-width="3"/>
    <ellipse cx="49" cy="21.5" rx="8" ry="8" fill="#F37A47" stroke="#182E32" stroke-width="3.5"/>
    <ellipse cx="48" cy="20" rx="3" ry="3" fill="#FFE1AF"/>`,
  'atlas-answer':`
    <path d="M 14 5 L 63 5 L 84 25 L 84 86 L 14 86 Z" fill="#FFE1AF" stroke="#182E32" stroke-width="3.8"/>
    <path d="M 19 10 L 59 10 L 59 29 L 79 29 L 79 80 L 19 80 Z" fill="#FFFDF8"/>
    <path d="M 63 5 L 63 25 L 84 25 Z" fill="#F3B64A" stroke="#182E32" stroke-width="3.5"/>
    <path d="M 25 24 L 46 24 M 25 37 L 67 37 M 25 50 L 57 50 M 25 63 L 41 63" fill="none" stroke="#995212" stroke-width="4.8"/>
    <ellipse cx="68" cy="69" rx="26.5" ry="26.5" fill="#F3B64A" stroke="#995212" stroke-width="4"/>
    <ellipse cx="68" cy="69" rx="19" ry="19" fill="#FFF3CD" stroke="#995212" stroke-width="2.5"/>
    <path d="M 56 68 L 65 77 L 81 60" fill="none" stroke="#075F5B" stroke-width="6"/>`,
  'atlas-brief':`
    <path d="M 16 9 L 75 2 L 84 77 L 23 86 Z" fill="#8ABEAD" stroke="#182E32" stroke-width="2.8"/>
    <path d="M 7 12 L 58 12 L 75 29 L 75 95 L 7 95 Z" fill="#FFFDF8" stroke="#182E32" stroke-width="2.9"/>
    <path d="M 58 12 L 58 29 L 75 29 Z" fill="#FFE1AF" stroke="#182E32" stroke-width="2.5"/>
    <path d="M 17 27 L 42 27" fill="none" stroke="#075F5B" stroke-width="5"/>
    <path d="M 17 40 L 61 40 M 17 50 L 48 50 M 17 60 L 37 60" fill="none" stroke="#182E32" stroke-width="3"/>
    <path d="M 17 79 Q 22 68 25 76 Q 27 84 31 74 Q 35 69 35 78 L 41 77" fill="none" stroke="#26558A" stroke-width="2.6"/>
    <path d="M 44 82 L 50 66 L 82 19 Q 86 14 93 20 Q 99 24 95 29 L 63 75 Z" fill="#F3B64A" stroke="#182E32" stroke-width="2.7"/>
    <path d="M 82 19 L 93 27 L 95 29 Q 101 20 91 16 Q 85 13 82 19 Z" fill="#F37A47" stroke="#182E32" stroke-width="2.3"/>
    <path d="M 44 82 L 50 66 L 63 75 Z" fill="#FFE1AF" stroke="#182E32" stroke-width="2.1"/>
    <path d="M 44 82 L 47 74 L 53 79 Z" fill="#182E32" stroke="#182E32" stroke-width="1"/>
    <path d="M 55 67 L 80 31" fill="none" stroke="#FFFFFF" stroke-width="2.6"/>
    <path d="M 63 70 L 87 36" fill="none" stroke="#AD4523" stroke-width="2.5"/>
    <path d="M 78 25 L 82 19 L 95 29 L 91 35 Z" fill="#8ABEAD" stroke="#182E32" stroke-width="2"/>`,
  'atlas-picks':`
    <path d="M 2 28 L 37 11 L 62 60 L 27 79 Z" fill="#FFE1AF" stroke="#182E32" stroke-width="2.3"/>
    <path d="M 18 12 L 69 5 L 77 71 L 27 79 Z" fill="#8ABEAD" stroke="#182E32" stroke-width="2.4"/>
    <path d="M 32 16 L 93 23 L 85 91 L 24 85 Z" fill="#FFFDF8" stroke="#182E32" stroke-width="2.6"/>
    <path d="M 40 25 L 85 30 L 82 60 L 37 56 Z" fill="#E4F6EF" stroke="#075F5B" stroke-width="2.1"/>
    <path d="M 44 48 Q 60 22 76 50" fill="none" stroke="#075F5B" stroke-width="2.6"/>
    <ellipse cx="44" cy="48" rx="4" ry="4" fill="#8ABEAD" stroke="#182E32" stroke-width="1.6"/>
    <ellipse cx="59" cy="36" rx="4" ry="4" fill="#F3B64A" stroke="#182E32" stroke-width="1.6"/>
    <ellipse cx="76" cy="50" rx="4" ry="4" fill="#F37A47" stroke="#182E32" stroke-width="1.6"/>
    <ellipse cx="40" cy="69" rx="5.6" ry="5.6" fill="#075F5B"/>
    <ellipse cx="53" cy="71" rx="5.6" ry="5.6" fill="#26558A"/>
    <ellipse cx="66" cy="73" rx="5.6" ry="5.6" fill="#F37A47"/>
    <ellipse cx="81" cy="78" rx="15" ry="15" fill="#075F5B" stroke="#182E32" stroke-width="2"/>
    <path d="M 73.05 78 L 78.9 83.4 L 89.4 71.25" fill="none" stroke="#FFFFFF" stroke-width="3.3"/>`,
  'atlas-outline':`
    <rect x="10" y="14" width="87" height="79" rx="6" fill="#FFE1AF" stroke="#182E32" stroke-width="2.6"/>
    <rect x="5" y="9" width="87" height="79" rx="6" fill="#FFFDF8" stroke="#182E32" stroke-width="2.6"/>
    <ellipse cx="20" cy="16" rx="3.35" ry="3.35" fill="#075F5B"/>
    <path d="M 20 4 L 20 16" fill="none" stroke="#182E32" stroke-width="3.5"/>
    <ellipse cx="39" cy="16" rx="3.35" ry="3.35" fill="#075F5B"/>
    <path d="M 39 4 L 39 16" fill="none" stroke="#182E32" stroke-width="3.5"/>
    <ellipse cx="58" cy="16" rx="3.35" ry="3.35" fill="#075F5B"/>
    <path d="M 58 4 L 58 16" fill="none" stroke="#182E32" stroke-width="3.5"/>
    <ellipse cx="77" cy="16" rx="3.35" ry="3.35" fill="#075F5B"/>
    <path d="M 77 4 L 77 16" fill="none" stroke="#182E32" stroke-width="3.5"/>
    <path d="M 24 34 L 72 34 L 72 70 L 24 70" fill="none" stroke="#182E32" stroke-width="3"/>
    <rect x="14" y="26" width="20" height="16" rx="3" fill="#8ABEAD" stroke="#182E32" stroke-width="2.4"/>
    <rect x="62" y="26" width="20" height="16" rx="3" fill="#78ACD1" stroke="#182E32" stroke-width="2.4"/>
    <rect x="62" y="62" width="20" height="16" rx="3" fill="#F37A47" stroke="#182E32" stroke-width="2.4"/>
    <rect x="14" y="62" width="20" height="16" rx="3" fill="#F3B64A" stroke="#182E32" stroke-width="2.4"/>
    <path d="M 56 34 L 47 38.32 L 47 29.68 Z" fill="#182E32"/>
    <path d="M 72 58 L 67.68 49 L 76.32 49 Z" fill="#182E32"/>
    <path d="M 41 70 L 50 65.68 L 50 74.32 Z" fill="#182E32"/>`,
  'atlas-layers':`
    <path d="M 3 73 L 50 54 L 97 73 L 97 79 L 50 97 L 3 79 Z" fill="#075F5B" stroke="#182E32" stroke-width="2.2"/>
    <path d="M 50 91 L 97 73 L 97 79 L 50 97 Z" fill="#182E32"/>
    <path d="M 3 73 L 50 54 L 97 73 L 50 91 Z" fill="#A5D9CA" stroke="#182E32" stroke-width="2.2"/>
    <path d="M 3 49 L 50 30 L 97 49 L 97 55 L 50 73 L 3 55 Z" fill="#AD4523" stroke="#182E32" stroke-width="2.2"/>
    <path d="M 50 67 L 97 49 L 97 55 L 50 73 Z" fill="#182E32"/>
    <path d="M 3 49 L 50 30 L 97 49 L 50 67 Z" fill="#FFE6BA" stroke="#182E32" stroke-width="2.2"/>
    <path d="M 3 25 L 50 6 L 97 25 L 97 31 L 50 49 L 3 31 Z" fill="#26558A" stroke="#182E32" stroke-width="2.2"/>
    <path d="M 50 43 L 97 25 L 97 31 L 50 49 Z" fill="#182E32"/>
    <path d="M 3 25 L 50 6 L 97 25 L 50 43 Z" fill="#FFFEF9" stroke="#182E32" stroke-width="2.2"/>
    <path d="M 15 76 L 49 89 L 82 76" fill="none" stroke="#075F5B" stroke-width="2.3"/>
    <ellipse cx="22" cy="77" rx="4" ry="2.6" fill="#FFFFFF" stroke="#075F5B" stroke-width="2"/>
    <ellipse cx="78" cy="77" rx="4" ry="2.6" fill="#FFFFFF" stroke="#075F5B" stroke-width="2"/>
    <path d="M 15 52 Q 50 75 85 52" fill="none" stroke="#AD4523" stroke-width="3"/>
    <ellipse cx="26" cy="58" rx="4" ry="3" fill="#F3B64A" stroke="#AD4523" stroke-width="1.6"/>
    <ellipse cx="50" cy="63" rx="4" ry="3" fill="#F3B64A" stroke="#AD4523" stroke-width="1.6"/>
    <ellipse cx="74" cy="58" rx="4" ry="3" fill="#F3B64A" stroke="#AD4523" stroke-width="1.6"/>
    <path d="M 30 25 L 57 15 M 43 29 L 70 19 M 54 33 L 67 28" fill="none" stroke="#26558A" stroke-width="3.4"/>`,
  'atlas-review':`
    <rect x="7" y="10" width="68" height="83" rx="6" fill="#8ABEAD" stroke="#182E32" stroke-width="2.8"/>
    <rect x="14" y="17" width="54" height="68" rx="2" fill="#FFFDF8" stroke="#182E32" stroke-width="2.4"/>
    <path d="M 26 20 L 26 9 L 34 9 Q 35 2 42 2 Q 49 2 50 9 L 57 9 L 57 20 Z" fill="#F3B64A" stroke="#182E32" stroke-width="2.6"/>
    <path d="M 20 34 L 24 38 L 31 29" fill="none" stroke="#075F5B" stroke-width="3.1"/>
    <path d="M 37 34 L 56 34" fill="none" stroke="#182E32" stroke-width="2.7"/>
    <path d="M 20 51 L 24 55 L 31 46" fill="none" stroke="#075F5B" stroke-width="3.1"/>
    <path d="M 37 51 L 56 51" fill="none" stroke="#182E32" stroke-width="2.7"/>
    <path d="M 20 68 L 24 72 L 31 63" fill="none" stroke="#075F5B" stroke-width="3.1"/>
    <path d="M 37 68 L 56 68" fill="none" stroke="#182E32" stroke-width="2.7"/>
    <path d="M 71 74 L 78 67 L 95 84 C 102 90 93 99 87 94 Z" fill="#F3B64A" stroke="#182E32" stroke-width="3"/>
    <ellipse cx="64" cy="59" rx="22" ry="22" fill="#075F5B" stroke="#182E32" stroke-width="3"/>
    <ellipse cx="64" cy="59" rx="17" ry="17" fill="#FFFDF8" stroke="#182E32" stroke-width="2"/>
    <path d="M 54 59 L 61 66 L 75 51" fill="none" stroke="#075F5B" stroke-width="4.6"/>`,
  'atlas-memory':`
    <path d="M 11 20 C 11 1 89 1 89 20 L 89 78 C 89 99 11 99 11 78 Z" fill="#8ABEAD" stroke="#182E32" stroke-width="3"/>
    <path d="M 66 25 Q 84 23 87 18 L 87 79 Q 83 87 66 88 Z" fill="#138073"/>
    <path d="M 11 20 C 11 41 89 41 89 20" fill="none" stroke="#182E32" stroke-width="3"/>
    <path d="M 11 40 C 11 61 89 61 89 40" fill="none" stroke="#182E32" stroke-width="3"/>
    <path d="M 11 60 C 11 81 89 81 89 60" fill="none" stroke="#182E32" stroke-width="3"/>
    <ellipse cx="50" cy="20" rx="39" ry="14" fill="#FFE1AF" stroke="#182E32" stroke-width="3"/>
    <path d="M 23 38 L 32 40.7" fill="none" stroke="#FFFFFF" stroke-width="3.8"/>
    <path d="M 23 58 L 32 60.7" fill="none" stroke="#FFFFFF" stroke-width="3.8"/>
    <path d="M 23 78 L 32 80.7" fill="none" stroke="#FFFFFF" stroke-width="3.8"/>`,
  'atlas-planner':`
    <path d="M 10.83 68.33 Q 10 53.33 16.67 45.83 Q 9.17 38.33 14.17 24.17 L 10.83 25 L 15.83 18.33 Q 12.5 13.33 12.5 3.33 Q 22.5 5.83 26.67 10.83 Q 45 0.83 65 10.83 Q 70 5.83 79.17 3.33 Q 79.17 12.5 75.83 18.33 L 80.83 25 L 77.5 24.17 Q 82.5 38.33 75 45.83 Q 83.33 55 80.83 68.33 Z" fill="#A05B33" stroke="#182E32" stroke-width="2.5"/>
    <path d="M 17.5 69.17 Q 18.33 45 35 41.67 L 56.67 41.67 Q 73.33 46.67 74.17 69.17 Z" fill="#FFFDF8" stroke="#182E32" stroke-width="1.67"/>
    <path d="M 26.67 13.33 Q 45 2.5 65 13.33 L 45.83 30.83 Z" fill="#F3B64A"/>
    <path d="M 15.83 7.5 Q 24.17 11.67 29.17 19.17 L 20.83 16.67 Z" fill="#182E32"/>
    <path d="M 45 34.17 Q 38.33 18.33 22.5 19.17 Q 10.83 25 14.17 37.5 L 11.67 36.67 Q 15 47.5 28.33 50.83 L 26.67 52.5 Q 38.33 52.5 45 43.33 Z" fill="#F8D594" stroke="#182E32" stroke-width="1.83"/>
    <path d="M 15.83 13.33 Q 30.83 15.83 45 30.83 L 42.5 41.67 Q 30.83 54.17 19.17 41.67 Q 12.5 35 22.5 25 Z" fill="#FFFDF8"/>
    <path d="M 24.17 45.83 L 28.33 46.67 M 32.5 47.5 L 35.83 45.83 M 32.5 54.17 L 34.17 56.67 L 35.83 54.17 M 39.17 57.5 L 40.83 60 L 42.5 57.5" fill="none" stroke="#A05B33" stroke-width="1.67"/>
    <path d="M 16.67 11.67 Q 35.83 15.83 44.17 30 Q 33.33 22.5 22.5 21.67 Z" fill="#FFFDF8" stroke="#182E32" stroke-width="1.67"/>
    <path d="M 33.33 12.5 L 37.5 15.83 M 40 10.83 L 42.5 15 M 40.83 19.17 L 43.33 22.5" fill="none" stroke="#A05B33" stroke-width="1.92"/>
    <ellipse cx="31.665" cy="35.005" rx="8.335" ry="8.335" fill="#F3B64A" stroke="#182E32" stroke-width="1.75"/>
    <ellipse cx="32.505" cy="36.665" rx="5.835" ry="5.835" fill="#182E32"/>
    <ellipse cx="30.835" cy="34.165" rx="1.835" ry="1.835" fill="#FFFDF8"/>
    <ellipse cx="30" cy="34.17" rx="12.5" ry="12.5" fill="none" stroke="#182E32" stroke-width="2.5"/>
    <path d="M 13.33 32.5 L 17.5 32.5" fill="none" stroke="#182E32" stroke-width="2.67"/>
    <path d="M 75.83 7.5 Q 67.5 11.67 62.5 19.17 L 70.83 16.67 Z" fill="#182E32"/>
    <path d="M 46.67 34.17 Q 53.33 18.33 69.17 19.17 Q 80.83 25 77.5 37.5 L 80 36.67 Q 76.67 47.5 63.33 50.83 L 65 52.5 Q 53.33 52.5 46.67 43.33 Z" fill="#F8D594" stroke="#182E32" stroke-width="1.83"/>
    <path d="M 75.83 13.33 Q 60.83 15.83 46.67 30.83 L 49.17 41.67 Q 60.83 54.17 72.5 41.67 Q 79.17 35 69.17 25 Z" fill="#FFFDF8"/>
    <path d="M 67.5 45.83 L 63.33 46.67 M 59.17 47.5 L 55.83 45.83 M 59.17 54.17 L 57.5 56.67 L 55.83 54.17 M 52.5 57.5 L 50.83 60 L 49.17 57.5" fill="none" stroke="#A05B33" stroke-width="1.67"/>
    <path d="M 75 11.67 Q 55.83 15.83 47.5 30 Q 58.33 22.5 69.17 21.67 Z" fill="#FFFDF8" stroke="#182E32" stroke-width="1.67"/>
    <path d="M 58.33 12.5 L 54.17 15.83 M 51.67 10.83 L 49.17 15 M 50.83 19.17 L 48.33 22.5" fill="none" stroke="#A05B33" stroke-width="1.92"/>
    <ellipse cx="60.005" cy="35.005" rx="8.335" ry="8.335" fill="#F3B64A" stroke="#182E32" stroke-width="1.75"/>
    <ellipse cx="59.165" cy="36.665" rx="5.835" ry="5.835" fill="#182E32"/>
    <ellipse cx="60.835" cy="34.165" rx="1.835" ry="1.835" fill="#FFFDF8"/>
    <ellipse cx="61.67" cy="34.17" rx="12.5" ry="12.5" fill="none" stroke="#182E32" stroke-width="2.5"/>
    <path d="M 78.33 32.5 L 74.17 32.5" fill="none" stroke="#182E32" stroke-width="2.67"/>
    <path d="M 40.83 40.83 Q 45.83 35.83 50.83 40.83 L 45.83 50 Z" fill="#F3B64A" stroke="#182E32" stroke-width="2"/>
    <path d="M 42.5 34.17 Q 45.83 30 49.17 34.17" fill="none" stroke="#182E32" stroke-width="2.5"/>
    <path d="M 5.83 57.5 L 45.83 65.83 L 85.83 57.5 L 85.83 80.83 Q 62.5 80.83 49.17 88.33 L 42.5 88.33 Q 29.17 80.83 5.83 80.83 Z" fill="#075F5B" stroke="#182E32" stroke-width="2.5"/>
    <path d="M 9.17 53.33 Q 29.17 51.67 45.83 63.33 Q 60 52.5 82.5 53.33 L 82.5 76.67 Q 60.83 76.67 45.83 85.83 Q 31.67 76.67 9.17 76.67 Z" fill="#FFFDF8" stroke="#182E32" stroke-width="2.17"/>
    <path d="M 45.83 63.33 L 45.83 85.83" fill="none" stroke="#182E32" stroke-width="1.92"/>
    <path d="M 19.17 62.5 L 28.33 70 L 37.5 65.83" fill="none" stroke="#075F5B" stroke-width="2.25"/>
    <ellipse cx="19.165" cy="62.495" rx="2.665" ry="2.665" fill="#9ADACA" stroke="#075F5B" stroke-width="1.67"/>
    <ellipse cx="28.335" cy="69.995" rx="2.665" ry="2.665" fill="#F3B64A" stroke="#075F5B" stroke-width="1.67"/>
    <ellipse cx="37.495" cy="65.835" rx="2.665" ry="2.665" fill="#9ADACA" stroke="#075F5B" stroke-width="1.67"/>
    <path d="M 51.67 65.83 Q 60.83 60.83 70.83 60.83 M 51.67 70.83 Q 59.17 66.67 68.33 66.67 M 51.67 75.83 L 59.17 72.5" fill="none" stroke="#075F5B" stroke-width="2.33"/>
    <path d="M 67.5 75 L 68.33 63.33 L 87.5 24.17 Q 89.17 20 94.17 22.5 Q 99.17 25 96.67 29.17 L 76.67 68.33 Z" fill="#F3B64A" stroke="#182E32" stroke-width="2.17"/>
    <path d="M 67.5 75 L 68.33 63.33 L 76.67 68.33 Z" fill="#F8D594" stroke="#182E32" stroke-width="1.75"/>
    <path d="M 67.5 75 L 67.5 69.17 L 71.67 71.67 Z" fill="#182E32" stroke="#182E32" stroke-width="1.33"/>
    <path d="M 72.5 64.17 L 88.33 32.5" fill="none" stroke="#AD4523" stroke-width="1.67"/>
    <path d="M 85 29.17 L 94.17 34.17 L 92.5 37.5 L 83.33 32.5 Z" fill="#9ADACA" stroke="#182E32" stroke-width="1.67"/>
    <path d="M 85.83 27.5 L 87.5 24.17 Q 89.17 20 94.17 22.5 Q 99.17 25 96.67 29.17 L 95 32.5 Z" fill="#AD4523" stroke="#182E32" stroke-width="1.92"/>
    <path d="M 9.17 49.17 Q 0 56.67 4.17 71.67 Q 8.33 76.67 20 74.17 Q 16.67 59.17 9.17 49.17 Z" fill="#A05B33" stroke="#182E32" stroke-width="2.25"/>
    <path d="M 85 49.17 Q 95 57.5 88.33 71.67 Q 83.33 75.83 74.17 73.33 Q 76.67 60 85 49.17 Z" fill="#A05B33" stroke="#182E32" stroke-width="2.25"/>
    <path d="M 6.67 62.5 L 10 69.17 M 10 59.17 L 15 70.83 M 85 62.5 L 82.5 68.33 M 82.5 59.17 L 78.33 69.17" fill="none" stroke="#F8D594" stroke-width="2"/>`,
  'atlas-author':`
    <path d="M 2.73 91.82 Q 3.64 73.64 10 66.36 Q 14.55 60.91 23.64 59.09 L 44.55 54.55 Q 55.45 55.45 61.82 62.73 L 73.64 53.64 L 87.27 61.82 L 80 88.18 L 41.82 94.55 L 7.27 94.55 Q 2.73 94.55 2.73 91.82 Z" fill="#075F5B" stroke="#182E32" stroke-width="2.55"/>
    <path d="M 4.55 90 Q 5.45 69.09 17.27 66.36 Q 23.64 67.27 23.64 81.82 L 22.73 91.82 L 4.55 91.82 Z" fill="#368679"/>
    <path d="M 4.55 91.82 L 14.55 83.64 L 20 74.55 L 24.55 84.55 L 32.73 92.73 Z" fill="#154A45"/>
    <path d="M 23.64 60 L 30 54.55 L 42.73 52.73 L 51.82 60 L 48.18 82.73 L 39.09 90 Z" fill="#FFFDF8" stroke="#182E32" stroke-width="1.91"/>
    <path d="M 25.45 42.73 L 26.36 57.27 L 40 66.36 L 45.45 58.18 L 45.45 43.64 Z" fill="#EFA96A" stroke="#182E32" stroke-width="2.18"/>
    <path d="M 22.73 59.09 L 27.27 54.55 L 40 65.45 L 35.45 73.64 Z" fill="#FFFDF8" stroke="#182E32" stroke-width="1.82"/>
    <path d="M 21.82 58.18 L 26.36 55.45 L 40 86.36 L 21.82 70.91 L 24.55 67.27 L 17.27 66.36 Z" fill="#8ABEAD" stroke="#182E32" stroke-width="1.91"/>
    <path d="M 14.55 35.45 Q 7.27 26.36 14.55 16.36 Q 12.73 13.64 11.82 10.91 Q 18.18 13.64 24.55 8.18 C 32.73 1.82 42.73 0.91 48.18 4.55 Q 53.64 1.82 59.09 3.64 Q 57.27 5.45 57.27 7.27 Q 69.09 8.18 64.55 19.09 L 59.09 28.18 L 30.91 50 L 22.73 53.64 Q 17.27 49.09 16.36 44.55 Z" fill="#593F32" stroke="#182E32" stroke-width="2.55"/>
    <path d="M 24.55 35.45 L 30 16.36 Q 40 11.82 57.27 15.45 Q 60 23.64 59.09 31.82 L 63.64 42.73 Q 64.55 45.45 59.09 45.45 Q 59.09 56.36 51.82 58.18 Q 40 59.09 30.91 50 L 24.55 44.55 Z" fill="#FFDFB1" stroke="#182E32" stroke-width="2.27"/>
    <path d="M 23.64 37.27 L 27.27 23.64 Q 42.73 23.64 54.55 15.45 Q 50.91 22.73 34.55 27.27 Q 28.18 40.91 42.73 55.45 L 32.73 50 L 24.55 43.64 Z" fill="#F0AE71"/>
    <path d="M 28.18 46.36 Q 31.82 54.55 46.36 57.27" fill="none" stroke="#182E32" stroke-width="2.18"/>
    <path d="M 17.27 34.55 Q 18.18 26.36 22.73 20 Q 30.91 7.27 45.45 9.09 Q 59.09 5.45 63.64 17.27 Q 55.45 18.18 52.73 14.55 Q 45.45 22.73 30.91 22.73 L 27.27 35.45 L 21.82 36.36 Z" fill="#593F32"/>
    <path d="M 63.64 18.18 Q 58.18 19.09 52.73 14.55 Q 45.45 22.73 30.91 22.73 L 27.27 34.55" fill="none" stroke="#182E32" stroke-width="2.55"/>
    <path d="M 20 20 Q 29.09 7.27 44.55 7.27 Q 38.18 8.18 30 16.36 Q 36.36 12.73 42.73 11.82 Q 37.27 17.27 20 20 Z" fill="#A26A42"/>
    <path d="M 16.36 29.09 Q 16.36 23.64 20 21.82" fill="none" stroke="#B27A4F" stroke-width="2.27"/>
    <path d="M 26.36 34.55 C 20.91 26.36 12.73 32.73 18.18 40.91 Q 21.82 47.27 27.27 44.55" fill="#FFDFB1" stroke="#182E32" stroke-width="2.36"/>
    <path d="M 20.91 36.36 Q 24.55 35.45 24.55 40.91" fill="none" stroke="#AD4523" stroke-width="1.73"/>
    <ellipse cx="60.915" cy="34.54" rx="7.275" ry="8.18" fill="#FFFDF8" stroke="#182E32" stroke-width="2.36"/>
    <ellipse cx="41.365" cy="36.815" rx="9.545" ry="9.545" fill="#FFFDF8" stroke="#182E32" stroke-width="2.64"/>
    <path d="M 24.55 32.73 L 31.82 35.45 M 50.91 34.55 Q 51.82 33.64 53.64 34.55" fill="none" stroke="#182E32" stroke-width="2.55"/>
    <path d="M 38.18 24.55 Q 44.55 22.73 49.09 26.36 M 54.55 24.55 L 59.09 23.64" fill="none" stroke="#593F32" stroke-width="2.27"/>
    <ellipse cx="45.185" cy="38.905" rx="2.455" ry="2.545" fill="#182E32"/>
    <ellipse cx="62.045" cy="36.825" rx="2.045" ry="2.275" fill="#182E32"/>
    <path d="M 47.27 49.09 Q 52.73 51.82 56.36 47.27" fill="none" stroke="#182E32" stroke-width="2"/>
    <path d="M 24.55 91.82 L 40 70.91 L 90.91 65.45 L 92.73 70 L 75.45 97.27 L 25.45 97.27 Z" fill="#26558A" stroke="#182E32" stroke-width="2.45"/>
    <path d="M 24.55 92.73 L 43.64 66.36 L 91.82 65.45 L 74.55 92.73 Z" fill="#FFFDF8" stroke="#182E32" stroke-width="2.45"/>
    <path d="M 42.73 86.36 L 52.73 75.45 L 64.55 82.73 L 75.45 73.64" fill="none" stroke="#182E32" stroke-width="2.18"/>
    <ellipse cx="42.725" cy="86.365" rx="2.725" ry="2.725" fill="#8ABEAD" stroke="#182E32" stroke-width="1.55"/>
    <ellipse cx="52.73" cy="75.45" rx="3.18" ry="3.18" fill="#F3B64A" stroke="#182E32" stroke-width="1.55"/>
    <ellipse cx="64.54" cy="82.73" rx="3.18" ry="3.18" fill="#8ABEAD" stroke="#182E32" stroke-width="1.55"/>
    <path d="M 14.55 89.09 L 25.45 81.82 Q 31.82 77.27 37.27 77.27 Q 41.82 79.09 37.27 82.73 L 33.64 84.55 Q 40 87.27 34.55 91.82 L 30 95.45 L 16.36 94.55 Z" fill="#FFDFB1" stroke="#182E32" stroke-width="2.27"/>
    <path d="M 29.09 88.18 L 34.55 84.55 M 30.91 91.82 L 36.36 88.18" fill="none" stroke="#AD4523" stroke-width="1.64"/>
    <path d="M 13.64 85.45 L 20.91 82.73 L 27.27 95.45 L 15.45 95.45 Z" fill="#FFFDF8" stroke="#182E32" stroke-width="2.18"/>
    <path d="M 3.64 86.36 L 15.45 80.91 L 21.82 95.45 L 7.27 95.45 Q 1.82 95.45 3.64 86.36 Z" fill="#075F5B" stroke="#182E32" stroke-width="2.45"/>
    <ellipse cx="14.865" cy="90.315" rx="2.135" ry="2.135" fill="#F3B64A"/>
    <path d="M 70 61.82 L 69.09 53.64 Q 70 50.91 74.55 51.82 L 86.36 55.45 Q 91.82 57.27 88.18 65.45 Q 82.73 70 76.36 66.36 Z" fill="#EFAD72" stroke="#182E32" stroke-width="2.27"/>
    <path d="M 70 64.55 L 87.27 22.73 Q 89.09 19.09 94.55 21.82 Q 99.09 23.64 97.27 27.27 L 79.09 69.09 L 69.09 77.27 Z" fill="#F3B64A" stroke="#182E32" stroke-width="2.45"/>
    <path d="M 70.91 64.55 L 79.09 68.18 L 69.09 77.27 Z" fill="#FFDFB1" stroke="#182E32" stroke-width="1.82"/>
    <path d="M 69.09 77.27 L 70 70.91 L 74.55 73.64 Z" fill="#182E32"/>
    <path d="M 76.36 65.45 L 90.91 31.82" fill="none" stroke="#AD4523" stroke-width="2.73"/>
    <path d="M 85.45 27.27 L 87.27 22.73 Q 89.09 19.09 94.55 21.82 Q 99.09 23.64 97.27 27.27 L 95.45 31.82 Z" fill="#AD4523" stroke="#182E32" stroke-width="2.27"/>
    <path d="M 85.45 27.27 L 95.45 31.82 L 93.64 36.36 L 83.64 31.82 Z" fill="#8ABEAD" stroke="#182E32" stroke-width="1.91"/>
    <path d="M 70 62.73 Q 69.09 59.09 71.82 55.45 L 77.27 51.82 Q 82.73 50 83.64 54.55 L 78.18 60 Q 74.55 65.45 70 62.73 Z" fill="#FFDFB1" stroke="#182E32" stroke-width="2.27"/>
    <path d="M 87.27 54.55 Q 91.82 57.27 89.09 61.82 Q 86.36 67.27 81.82 67.27 L 78.18 65.45 Q 75.45 62.73 80.91 60.91 Q 79.09 57.27 81.82 54.55 Q 83.64 52.73 87.27 54.55 Z" fill="#FFDFB1" stroke="#182E32" stroke-width="2"/>
    <path d="M 80.91 60.91 L 86.36 61.82" fill="none" stroke="#AD4523" stroke-width="1.73"/>
    <path d="M 40.91 38.18 Q 43.64 35.45 47.27 36.36" fill="none" stroke="#182E32" stroke-width="2"/>
    <path d="M 59.09 36.36 Q 60.91 34.55 63.64 34.55" fill="none" stroke="#182E32" stroke-width="2"/>`
  };
  const rules=[
    ['rerank',/重排|重新排序|重新评分|\b(?:re-?rank|re-?score)(?:ing)?\b/i],
    ['retrieve',/检索|搜索|\b(?:retriev(?:e|al)|search)\b/i],
    ['query',/问题|提问|查询|\b(?:query|question)\b/i],
    ['answer',/回答|答案|\banswer\b/i],
    ['picks',/选材|挑选参考|风格参考|\b(?:style picks|picked references)\b/i],
    ['outline',/提纲|大纲|\boutline\b/i],
    ['layers',/图层|分层绘制|渲染|\b(?:layers?|render(?:er)?)\b/i],
    ['review',/评审|审核|检查|\b(?:checks?|review)\b/i],
    ['memory',/保存偏好|风格记忆|\b(?:style memory|save style)\b/i],
    ['planner',/规划|构思|\bplan(?:ner|ning)?\b/i],
    ['author',/作者|人工改|\bauthor\b/i],
    ['brief',/任务描述|\bbrief\b/i]
  ];
  const inks={
    press:{'#182E32':'#362631','#075F5B':'#305244','#26558A':'#67233C','#AD4523':'#67233C',
      '#8ABEAD':'#A3BD9F','#F37A47':'#C79143','#F3B64A':'#C79143','#78ACD1':'#DEBD82','#995212':'#67233C'},
    studio:{'#182E32':'#202B44','#075F5B':'#087378','#26558A':'#17449F','#AD4523':'#A22F11',
      '#8ABEAD':'#76D7CB','#F37A47':'#DB4E24','#F3B64A':'#FF7749','#78ACD1':'#7CAAF9','#995212':'#17449F'}
  };
  const has=id=>typeof id==='string'&&Object.hasOwn(shapes,id);
  function match(text){
    const result=rules.find(([,pattern])=>pattern.test(text));
    if(result)return 'atlas-'+result[0];
  }
  function svg(id,starter){
    if(!has(id))throw Error('请选择已内置的插图');
    const palette=Object.hasOwn(inks,starter)?inks[starter]:{};
    return '<svg>'+shapes[id].replace(/#[a-f0-9]{6}/gi,c=>palette[c.toUpperCase()]||c)+'</svg>';
  }
  const api=Object.freeze({has,match,svg});
  globalThis.AtlasStarterIcons=api;
  if(typeof module!=='undefined')module.exports=api;
})();
