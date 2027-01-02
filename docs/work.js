'use strict'
const workLessons = [
  {
    "kind": "대화",
    "title": "시제품 분할 납품 협상",
    "topic": "납기·협상",
    "domain": "업무",
    "question": "금요일에 받을 수 있는 수량과 조건은?",
    "answer": "발주서를 정오까지 수정하면 금요일에 12개를 받고 나머지는 다음 주 화요일에 받는다. 추가 운임은 없다.",
    "lines": [
      {
        "en": "Could you get all thirty samples to us by Friday?",
        "ko": "금요일까지 샘플 30개를 모두 받을 수 있을까요?",
        "question": "요청 수량과 기한은?",
        "chunks": [
          [
            "Could you get all thirty samples",
            "샘플 30개 전부를 보내 주실 수 있나요"
          ],
          [
            "to us by Friday?",
            "저희에게 금요일까지"
          ]
        ],
        "speaker": "A",
        "tone": "serious",
        "blanks": [
          "Could you get all thirty samples"
        ]
      },
      {
        "en": "We can ship twelve today, but the rest won't arrive until next Tuesday.",
        "ko": "오늘 12개는 보낼 수 있지만 나머지는 다음 주 화요일에야 도착해요.",
        "question": "나머지의 도착일은?",
        "chunks": [
          [
            "We can ship twelve today,",
            "오늘 12개는 출하할 수 있어요"
          ],
          [
            "but the rest won't arrive",
            "하지만 나머지는 도착하지 않아요"
          ],
          [
            "until next Tuesday.",
            "다음 주 화요일까지는"
          ]
        ],
        "speaker": "B",
        "tone": "serious",
        "blanks": [
          "but the rest won't arrive"
        ]
      },
      {
        "en": "Would splitting the order cost us extra?",
        "ko": "분할 납품을 받으면 추가 비용이 드나요?",
        "question": "어떤 비용을 우려하나?",
        "chunks": [
          [
            "Would splitting the order",
            "주문을 나누는 것이"
          ],
          [
            "cost us extra?",
            "저희에게 추가 비용을 발생시키나요"
          ]
        ],
        "speaker": "A",
        "tone": "serious",
        "blanks": [
          "Would splitting the order"
        ]
      },
      {
        "en": "We'll cover the extra freight if you revise the purchase order by noon.",
        "ko": "정오까지 발주서를 수정해 주시면 추가 운임은 저희가 부담하겠습니다.",
        "question": "운임 부담 조건은?",
        "chunks": [
          [
            "We'll cover the extra freight",
            "추가 운임은 저희가 부담합니다"
          ],
          [
            "if you revise the purchase order by noon.",
            "정오까지 발주서를 수정해 주시면"
          ]
        ],
        "speaker": "B",
        "tone": "serious",
        "blanks": [
          "if you revise the purchase order by noon"
        ]
      },
      {
        "en": "I'll send it over right away, provided those twelve arrive by Friday.",
        "ko": "12개가 금요일까지 도착한다면 수정본을 바로 보내겠습니다.",
        "question": "바로 보내기 위한 전제는?",
        "chunks": [
          [
            "I'll send it over right away,",
            "그것을 바로 보내 드릴게요"
          ],
          [
            "provided those twelve arrive by Friday.",
            "그 12개가 금요일까지 도착한다면요"
          ]
        ],
        "speaker": "A",
        "tone": "serious",
        "blanks": [
          "provided those twelve arrive by Friday"
        ]
      },
      {
        "en": "I can guarantee Friday delivery for the first twelve.",
        "ko": "첫 12개는 금요일까지 확실히 배송해 드릴 수 있어요.",
        "question": "배송 보장 범위는?",
        "chunks": [
          [
            "I can guarantee Friday delivery",
            "금요일 배송을 보장할 수 있어요"
          ],
          [
            "for the first twelve.",
            "첫 12개에 대해서는"
          ]
        ],
        "speaker": "B",
        "tone": "serious",
        "blanks": [
          "I can guarantee Friday delivery"
        ]
      }
    ]
  },
  {
    "kind": "대화",
    "title": "설계 변경 적용 범위 확인",
    "topic": "설계·승인",
    "domain": "업무",
    "question": "어느 제품에 언제 변경을 적용하며 기존 재고는 어떻게 하는가?",
    "answer": "서면 승인 후 다음 시제품에만 적용한다. 이미 조립한 보드는 그대로 두고 재고는 별도 관리한다.",
    "lines": [
      {
        "en": "Does the new resistor value apply to the boards we've already built?",
        "ko": "새 저항값을 이미 조립한 보드에도 적용하나요?",
        "question": "무엇의 적용 범위를 묻나?",
        "chunks": [
          [
            "Does the new resistor value",
            "새 저항값이"
          ],
          [
            "apply to the boards we've already built?",
            "우리가 이미 조립한 보드에 적용되나요"
          ]
        ],
        "speaker": "A",
        "tone": "serious",
        "blanks": [
          "apply to the boards we've already built"
        ]
      },
      {
        "en": "No, leave those boards as they are for the comparison test.",
        "ko": "아니요, 비교 시험용으로 그 보드들은 그대로 두세요.",
        "question": "기존 보드를 유지하는 이유는?",
        "chunks": [
          [
            "No, leave those boards as they are",
            "아니요, 그 보드들은 그대로 두세요"
          ],
          [
            "for the comparison test.",
            "비교 시험을 위해"
          ]
        ],
        "speaker": "B",
        "tone": "serious",
        "blanks": [
          "No, leave those boards as they are"
        ]
      },
      {
        "en": "So we're changing only the next prototype batch, is that right?",
        "ko": "그럼 다음 시제품 물량에만 적용하는 게 맞나요?",
        "question": "적용 대상으로 이해한 범위는?",
        "chunks": [
          [
            "So we're changing only the next prototype batch,",
            "그러니까 우리는 다음 시제품 물량만 변경하는 거군요"
          ],
          [
            "is that right?",
            "맞나요"
          ]
        ],
        "speaker": "A",
        "tone": "serious",
        "blanks": [
          "So we're changing only the next prototype batch"
        ]
      },
      {
        "en": "That's right, but hold off until we get written approval.",
        "ko": "맞아요. 단, 서면 승인을 받을 때까지는 보류하세요.",
        "question": "무엇을 기다려야 하나?",
        "chunks": [
          [
            "That's right, but hold off",
            "맞아요, 다만 보류하세요"
          ],
          [
            "until we get written approval.",
            "서면 승인을 받을 때까지"
          ]
        ],
        "speaker": "B",
        "tone": "serious",
        "blanks": [
          "until we get written approval"
        ]
      },
      {
        "en": "Should I set the remaining stock aside in the meantime?",
        "ko": "그동안 남은 재고는 따로 보관할까요?",
        "question": "재고를 어떻게 하자고 제안했나?",
        "chunks": [
          [
            "Should I set the remaining stock aside",
            "남은 재고는 따로 빼 둘까요"
          ],
          [
            "in the meantime?",
            "그동안"
          ]
        ],
        "speaker": "A",
        "tone": "serious",
        "blanks": [
          "Should I set the remaining stock aside"
        ]
      },
      {
        "en": "Yes, and label it clearly so nobody mixes up the two versions.",
        "ko": "네, 두 버전이 섞이지 않게 표시도 확실히 해 주세요.",
        "question": "표시가 필요한 이유는?",
        "chunks": [
          [
            "Yes, and label it clearly",
            "네, 그리고 표시를 명확히 해 주세요"
          ],
          [
            "so nobody mixes up the two versions.",
            "두 버전을 아무도 혼동하지 않도록"
          ]
        ],
        "speaker": "B",
        "tone": "serious",
        "blanks": [
          "so nobody mixes up the two versions"
        ]
      }
    ]
  },
  {
    "kind": "대화",
    "title": "간헐 고장 인수인계",
    "topic": "고장 분석",
    "domain": "업무",
    "question": "고장은 어떤 조건에서 나타났고 야간조가 할 일은?",
    "answer": "장시간 정지 뒤 첫 기동에서만 발생했다. 야간조는 재현 시 초기화 전에 로그를 저장하고 담당자에게 전화한다.",
    "lines": [
      {
        "en": "Were you able to reproduce the fault on the second unit?",
        "ko": "두 번째 장비에서 고장이 재현됐나요?",
        "question": "어느 장비를 확인하려 하나?",
        "chunks": [
          [
            "Were you able to reproduce the fault",
            "고장을 재현할 수 있었나요"
          ],
          [
            "on the second unit?",
            "두 번째 장비에서"
          ]
        ],
        "speaker": "A",
        "tone": "serious",
        "blanks": [
          "Were you able to reproduce the fault"
        ]
      },
      {
        "en": "Only on the first startup after the unit had been idle overnight.",
        "ko": "장비를 밤새 세워 둔 뒤 처음 기동할 때만 재현됐어요.",
        "question": "어떤 조건에서만 나타났나?",
        "chunks": [
          [
            "Only on the first startup",
            "첫 기동 때만요"
          ],
          [
            "after the unit had been idle overnight.",
            "장비가 밤새 가동되지 않은 뒤"
          ]
        ],
        "speaker": "B",
        "tone": "serious",
        "blanks": [
          "after the unit had been idle overnight"
        ]
      },
      {
        "en": "Did it happen again once the unit warmed up?",
        "ko": "장비가 예열된 뒤에도 다시 발생했나요?",
        "question": "어떤 조건의 재발을 묻나?",
        "chunks": [
          [
            "Did it happen again",
            "또 발생했나요"
          ],
          [
            "once the unit warmed up?",
            "장비가 예열된 후에"
          ]
        ],
        "speaker": "A",
        "tone": "serious",
        "blanks": [
          "once the unit warmed up"
        ]
      },
      {
        "en": "It ran fine all afternoon, so we still haven't pinned down the cause.",
        "ko": "오후 내내 정상이라 아직 원인을 특정하지 못했어요.",
        "question": "원인이 밝혀졌나?",
        "chunks": [
          [
            "It ran fine all afternoon,",
            "장비는 오후 내내 정상 작동했어요"
          ],
          [
            "so we still haven't pinned down the cause.",
            "그래서 아직 원인을 특정하지 못했어요"
          ]
        ],
        "speaker": "B",
        "tone": "serious",
        "blanks": [
          "so we still haven't pinned down the cause"
        ]
      },
      {
        "en": "I'll ask the night shift to save the logs before resetting anything.",
        "ko": "야간조에 초기화 전에 로그부터 저장해 달라고 할게요.",
        "question": "초기화 전에 무엇을 해야 하나?",
        "chunks": [
          [
            "I'll ask the night shift",
            "야간조에 부탁할게요"
          ],
          [
            "to save the logs before resetting anything.",
            "무엇이든 초기화하기 전에 로그를 저장하도록"
          ]
        ],
        "speaker": "A",
        "tone": "serious",
        "blanks": [
          "to save the logs before resetting anything"
        ]
      },
      {
        "en": "Have them call me as well if the fault comes back.",
        "ko": "고장이 재발하면 저한테도 전화 달라고 해 주세요.",
        "question": "언제 누구에게 연락하나?",
        "chunks": [
          [
            "Have them call me as well",
            "저한테도 전화하라고 해 주세요"
          ],
          [
            "if the fault comes back.",
            "고장이 다시 발생하면"
          ]
        ],
        "speaker": "B",
        "tone": "serious",
        "blanks": [
          "Have them call me as well"
        ]
      }
    ]
  },
  {
    "kind": "프레젠테이션",
    "title": "스위칭 시험 결과와 추가 검증",
    "topic": "기술·시험",
    "domain": "업무",
    "question": "새 저항값을 바로 채택할 수 없는 이유와 다음 조치는?",
    "answer": "프로브 위치가 달라 원인을 분리할 수 없고 손실도 늘었다. 동일한 측정 조건에서 재시험한 뒤 결정한다.",
    "lines": [
      {
        "en": "Today I'll walk you through the results of our latest switching tests.",
        "ko": "오늘은 최근 스위칭 시험 결과를 설명드리겠습니다.",
        "question": "발표의 주제는?",
        "chunks": [
          [
            "Today I'll walk you through",
            "오늘은 차례로 설명드리겠습니다"
          ],
          [
            "the results of our latest switching tests.",
            "최근 스위칭 시험 결과를"
          ]
        ],
        "speaker": "A",
        "tone": "serious",
        "blanks": [
          "the results of our latest switching tests"
        ]
      },
      {
        "en": "We increased the gate resistance to see whether we could reduce the voltage overshoot.",
        "ko": "전압 오버슈트가 줄어드는지 확인하려고 게이트 저항을 높였습니다.",
        "question": "변경한 것과 목적은?",
        "chunks": [
          [
            "We increased the gate resistance",
            "게이트 저항을 높였습니다"
          ],
          [
            "to see whether we could reduce the voltage overshoot.",
            "전압 오버슈트를 줄일 수 있는지 보려고"
          ]
        ],
        "speaker": "A",
        "tone": "serious",
        "blanks": [
          "to see whether we could reduce the voltage overshoot"
        ]
      },
      {
        "en": "The peak voltage dropped by twelve volts, but switching losses went up slightly.",
        "ko": "피크 전압은 12볼트 감소했지만 스위칭 손실은 소폭 증가했습니다.",
        "question": "두 지표는 각각 어떻게 변했나?",
        "chunks": [
          [
            "The peak voltage dropped by twelve volts,",
            "피크 전압이 12볼트 낮아졌습니다"
          ],
          [
            "but switching losses went up slightly.",
            "하지만 스위칭 손실은 조금 늘었습니다"
          ]
        ],
        "speaker": "A",
        "tone": "serious",
        "blanks": [
          "The peak voltage dropped by twelve volts"
        ]
      },
      {
        "en": "There's one important difference between the two test setups.",
        "ko": "두 시험 구성에는 중요한 차이가 하나 있습니다.",
        "question": "어떤 비교에 주의를 주고 있나?",
        "chunks": [
          [
            "There's one important difference",
            "중요한 차이가 하나 있습니다"
          ],
          [
            "between the two test setups.",
            "두 시험 구성 사이에"
          ]
        ],
        "speaker": "A",
        "tone": "serious",
        "blanks": [
          "There's one important difference"
        ]
      },
      {
        "en": "We moved the probe, so we can't attribute the entire drop to the resistor change alone.",
        "ko": "프로브 위치를 옮겼기 때문에 감소분 전체가 저항 변경 때문이라고 볼 수 없습니다.",
        "question": "감소 원인을 단정할 수 없는 이유는?",
        "chunks": [
          [
            "We moved the probe,",
            "프로브 위치를 바꿨습니다"
          ],
          [
            "so we can't attribute the entire drop",
            "그래서 감소분 전체를 ~ 때문이라고 볼 수 없습니다"
          ],
          [
            "to the resistor change alone.",
            "저항 변경에만"
          ]
        ],
        "speaker": "A",
        "tone": "serious",
        "blanks": [
          "so we can't attribute the entire drop"
        ]
      },
      {
        "en": "Before we settle on a value, we'll repeat both tests with the probe in exactly the same position.",
        "ko": "저항값을 확정하기 전에 프로브 위치를 동일하게 맞춰 두 시험을 다시 진행하겠습니다.",
        "question": "다음 시험에서 통제할 조건은?",
        "chunks": [
          [
            "Before we settle on a value,",
            "값을 확정하기 전에"
          ],
          [
            "we'll repeat both tests",
            "두 시험을 모두 반복하겠습니다"
          ],
          [
            "with the probe in exactly the same position.",
            "프로브를 정확히 같은 위치에 놓고"
          ]
        ],
        "speaker": "A",
        "tone": "serious",
        "blanks": [
          "with the probe in exactly the same position"
        ]
      }
    ]
  },
  {
    "kind": "프레젠테이션",
    "title": "외주 검사 비용과 손익분기점",
    "topic": "예산·구매",
    "domain": "업무",
    "question": "내부 검사 전환의 손익분기점과 결재 요청은?",
    "answer": "월 500개를 넘어야 절감 효과가 있고 현재는 400개다. 장비 구매를 미루고 외주 계약을 3개월 연장하자는 제안이다.",
    "lines": [
      {
        "en": "I'd like to explain why we're still paying an outside lab to inspect our parts.",
        "ko": "부품 검사를 계속 외부 시험소에 맡기는 이유를 설명드리겠습니다.",
        "question": "무엇을 계속 외주로 맡기고 있나?",
        "chunks": [
          [
            "I'd like to explain",
            "설명드리고 싶습니다"
          ],
          [
            "why we're still paying an outside lab",
            "왜 여전히 외부 시험소에 비용을 지불하는지"
          ],
          [
            "to inspect our parts.",
            "우리 부품을 검사하도록"
          ]
        ],
        "speaker": "A",
        "tone": "serious",
        "blanks": [
          "why we're still paying an outside lab"
        ]
      },
      {
        "en": "At first glance, bringing the work in-house looks considerably cheaper.",
        "ko": "얼핏 보면 사내 검사가 훨씬 저렴해 보입니다.",
        "question": "처음에 더 저렴해 보이는 방안은?",
        "chunks": [
          [
            "At first glance,",
            "언뜻 보기에는"
          ],
          [
            "bringing the work in-house",
            "그 업무를 사내로 가져오는 것이"
          ],
          [
            "looks considerably cheaper.",
            "훨씬 저렴해 보입니다"
          ]
        ],
        "speaker": "A",
        "tone": "serious",
        "blanks": [
          "bringing the work in-house"
        ]
      },
      {
        "en": "That estimate leaves out the cost of maintaining the equipment and training two additional technicians.",
        "ko": "그 견적에는 장비 유지비와 기술자 두 명의 추가 교육비가 빠져 있습니다.",
        "question": "빠진 비용 두 가지는?",
        "chunks": [
          [
            "That estimate leaves out",
            "그 견적은 포함하지 않습니다"
          ],
          [
            "the cost of maintaining the equipment",
            "장비 유지 비용을"
          ],
          [
            "and training two additional technicians.",
            "그리고 기술자 두 명을 추가로 교육하는 비용을"
          ]
        ],
        "speaker": "A",
        "tone": "serious",
        "blanks": [
          "and training two additional technicians"
        ]
      },
      {
        "en": "Once we factor those costs in, we only save money above five hundred units a month.",
        "ko": "그 비용을 반영하면 월 500개를 넘어야 비용이 절감됩니다.",
        "question": "월 몇 개를 넘어야 하나?",
        "chunks": [
          [
            "Once we factor those costs in,",
            "그 비용을 반영하면"
          ],
          [
            "we only save money",
            "우리가 비용을 절감하는 것은 오직"
          ],
          [
            "above five hundred units a month.",
            "월 500개를 초과할 때"
          ]
        ],
        "speaker": "A",
        "tone": "serious",
        "blanks": [
          "above five hundred units a month"
        ]
      },
      {
        "en": "We're currently averaging four hundred units, and demand is unlikely to pick up before the end of this quarter.",
        "ko": "현재 월평균 400개이며 이번 분기 안에 수요가 늘어날 가능성은 낮습니다.",
        "question": "현재 물량과 수요 전망은?",
        "chunks": [
          [
            "We're currently averaging four hundred units,",
            "현재 우리는 평균 400개입니다"
          ],
          [
            "and demand is unlikely to pick up",
            "그리고 수요는 늘어날 가능성이 낮습니다"
          ],
          [
            "before the end of this quarter.",
            "이번 분기가 끝나기 전에"
          ]
        ],
        "speaker": "A",
        "tone": "serious",
        "blanks": [
          "We're currently averaging four hundred units"
        ]
      },
      {
        "en": "I'm asking for approval to extend the contract for three months and postpone the equipment purchase.",
        "ko": "계약을 3개월 연장하고 장비 구매를 미루는 안건의 승인을 요청드립니다.",
        "question": "승인을 요청한 두 조치는?",
        "chunks": [
          [
            "I'm asking for approval",
            "승인을 요청드립니다"
          ],
          [
            "to extend the contract for three months",
            "계약을 3개월 연장하는 데 대한"
          ],
          [
            "and postpone the equipment purchase.",
            "그리고 장비 구매를 미루는 데 대한"
          ]
        ],
        "speaker": "A",
        "tone": "serious",
        "blanks": [
          "to extend the contract for three months"
        ]
      }
    ]
  },
  {
    "kind": "프레젠테이션",
    "title": "양산 준비 일정과 고객 대응",
    "topic": "프로젝트 관리",
    "domain": "업무",
    "question": "일정 지연에도 출시일을 유지하는 방안과 보고 기한은?",
    "answer": "문서 작업과 검증을 병행한다. 금요일까지 결과를 못 받으면 월요일 오전에 고객에게 알린다.",
    "lines": [
      {
        "en": "Let me bring you up to date on preparations for the production launch.",
        "ko": "양산 개시 준비 상황을 공유하겠습니다.",
        "question": "어떤 진행 상황을 보고하나?",
        "chunks": [
          [
            "Let me bring you up to date",
            "최신 상황을 알려 드리겠습니다"
          ],
          [
            "on preparations for the production launch.",
            "양산 개시 준비에 대해"
          ]
        ],
        "speaker": "A",
        "tone": "serious",
        "blanks": [
          "on preparations for the production launch"
        ]
      },
      {
        "en": "The updated drawings arrived three working days later than expected.",
        "ko": "수정 도면이 예정보다 영업일 기준 3일 늦게 도착했습니다.",
        "question": "얼마나 늦어졌나?",
        "chunks": [
          [
            "The updated drawings arrived",
            "수정 도면이 도착했습니다"
          ],
          [
            "three working days later than expected.",
            "예정보다 영업일 기준 3일 늦게"
          ]
        ],
        "speaker": "A",
        "tone": "serious",
        "blanks": [
          "three working days later than expected"
        ]
      },
      {
        "en": "Despite that delay, we still expect to meet the original launch date.",
        "ko": "지연에도 불구하고 원래 양산 개시일은 지킬 수 있을 전망입니다.",
        "question": "양산 개시일도 미뤄졌나?",
        "chunks": [
          [
            "Despite that delay,",
            "그 지연에도 불구하고"
          ],
          [
            "we still expect to meet",
            "여전히 맞출 수 있을 것으로 봅니다"
          ],
          [
            "the original launch date.",
            "원래의 양산 개시일을"
          ]
        ],
        "speaker": "A",
        "tone": "serious",
        "blanks": [
          "the original launch date"
        ]
      },
      {
        "en": "Rather than wait for validation to finish, we've started preparing the documentation in parallel with the tests.",
        "ko": "검증이 끝날 때까지 기다리지 않고 시험과 병행해 문서 준비를 시작했습니다.",
        "question": "어떤 업무를 병행하나?",
        "chunks": [
          [
            "Rather than wait for validation to finish,",
            "검증이 끝나기를 기다리기보다는"
          ],
          [
            "we've started preparing the documentation",
            "문서 준비에 착수했습니다"
          ],
          [
            "in parallel with the tests.",
            "시험과 병행해서"
          ]
        ],
        "speaker": "A",
        "tone": "serious",
        "blanks": [
          "Rather than wait for validation to finish"
        ]
      },
      {
        "en": "The only outstanding issue is whether the supplier can send us the final results by Friday.",
        "ko": "남은 문제는 공급사가 금요일까지 최종 결과를 보낼 수 있는지입니다.",
        "question": "남은 불확실성은 무엇인가?",
        "chunks": [
          [
            "The only outstanding issue",
            "유일하게 해결되지 않은 문제는"
          ],
          [
            "is whether the supplier can send us",
            "공급사가 저희에게 보낼 수 있는지입니다"
          ],
          [
            "the final results by Friday.",
            "금요일까지 최종 결과를"
          ]
        ],
        "speaker": "A",
        "tone": "serious",
        "blanks": [
          "is whether the supplier can send us"
        ]
      },
      {
        "en": "If we haven't received them by then, I'll notify the customer on Monday morning and outline our contingency plan.",
        "ko": "그때까지 받지 못하면 월요일 오전에 고객에게 알리고 비상 대책을 설명하겠습니다.",
        "question": "어떤 조건에서 언제 고객에게 연락하나?",
        "chunks": [
          [
            "If we haven't received them by then,",
            "그때까지 그것들을 받지 못하면"
          ],
          [
            "I'll notify the customer on Monday morning",
            "월요일 오전에 고객에게 알리겠습니다"
          ],
          [
            "and outline our contingency plan.",
            "그리고 비상 대책을 설명하겠습니다"
          ]
        ],
        "speaker": "A",
        "tone": "serious",
        "blanks": [
          "I'll notify the customer on Monday morning"
        ]
      }
    ]
  }
]

// Old local copies of shipped lessons keep their ranges and any user-edited meanings.
const workLiteralFixes = new Map([
  ["Could you get all thirty samples to us by Friday?", "Could you get all thirty samples", "전량 30개를 보내 주실 수 있나요", "샘플 30개 전부를 보내 주실 수 있나요"],
  ["Could you get all thirty samples to us by Friday?", "to us by Friday?", "금요일까지 저희 쪽으로", "저희에게 금요일까지"],
  ["We can ship twelve today, but the rest won't arrive until next Tuesday.", "We can ship twelve today,", "오늘 12개는 출하할 수 있지만", "오늘 12개는 출하할 수 있어요"],
  ["We can ship twelve today, but the rest won't arrive until next Tuesday.", "but the rest won't arrive", "나머지는 도착하지 않아요", "하지만 나머지는 도착하지 않아요"],
  ["We can ship twelve today, but the rest won't arrive until next Tuesday.", "until next Tuesday.", "다음 주 화요일이 되어야", "다음 주 화요일까지는"],
  ["Would splitting the order cost us extra?", "Would splitting the order", "주문을 나눠서 받으면", "주문을 나누는 것이"],
  ["Would splitting the order cost us extra?", "cost us extra?", "비용이 더 들까요", "저희에게 추가 비용을 발생시키나요"],
  ["I'll send it over right away, provided those twelve arrive by Friday.", "I'll send it over right away,", "바로 보내 드릴게요", "그것을 바로 보내 드릴게요"],
  ["Does the new resistor value apply to the boards we've already built?", "apply to the boards we've already built?", "이미 조립한 보드에도 적용되나요", "우리가 이미 조립한 보드에 적용되나요"],
  ["So we're changing only the next prototype batch, is that right?", "So we're changing only the next prototype batch,", "그럼 다음 시제품 물량만 변경하는 거죠", "그러니까 우리는 다음 시제품 물량만 변경하는 거군요"],
  ["Only on the first startup after the unit had been idle overnight.", "after the unit had been idle overnight.", "장비를 밤새 세워 둔 뒤", "장비가 밤새 가동되지 않은 뒤"],
  ["Did it happen again once the unit warmed up?", "once the unit warmed up?", "장비가 따뜻해진 뒤에도", "장비가 예열된 후에"],
  ["It ran fine all afternoon, so we still haven't pinned down the cause.", "It ran fine all afternoon,", "오후 내내 잘 작동했지만", "장비는 오후 내내 정상 작동했어요"],
  ["I'll ask the night shift to save the logs before resetting anything.", "I'll ask the night shift", "야간조에 요청할게요", "야간조에 부탁할게요"],
  ["The peak voltage dropped by twelve volts, but switching losses went up slightly.", "The peak voltage dropped by twelve volts,", "피크 전압은 12볼트 낮아졌지만", "피크 전압이 12볼트 낮아졌습니다"],
  ["The peak voltage dropped by twelve volts, but switching losses went up slightly.", "but switching losses went up slightly.", "스위칭 손실은 조금 늘었습니다", "하지만 스위칭 손실은 조금 늘었습니다"],
  ["We moved the probe, so we can't attribute the entire drop to the resistor change alone.", "so we can't attribute the entire drop", "그래서 감소분 전체의 원인을 돌릴 수 없습니다", "그래서 감소분 전체를 ~ 때문이라고 볼 수 없습니다"],
  ["We moved the probe, so we can't attribute the entire drop to the resistor change alone.", "to the resistor change alone.", "저항 변경만으로는", "저항 변경에만"],
  ["Before we settle on a value, we'll repeat both tests with the probe in exactly the same position.", "Before we settle on a value,", "저항값을 확정하기 전에", "값을 확정하기 전에"],
  ["I'd like to explain why we're still paying an outside lab to inspect our parts.", "I'd like to explain", "설명드리겠습니다", "설명드리고 싶습니다"],
  ["I'd like to explain why we're still paying an outside lab to inspect our parts.", "to inspect our parts.", "부품 검사를 위해", "우리 부품을 검사하도록"],
  ["At first glance, bringing the work in-house looks considerably cheaper.", "bringing the work in-house", "검사를 사내로 가져오는 것이", "그 업무를 사내로 가져오는 것이"],
  ["That estimate leaves out the cost of maintaining the equipment and training two additional technicians.", "That estimate leaves out", "그 견적에는 빠져 있습니다", "그 견적은 포함하지 않습니다"],
  ["That estimate leaves out the cost of maintaining the equipment and training two additional technicians.", "the cost of maintaining the equipment", "장비 유지 비용과", "장비 유지 비용을"],
  ["That estimate leaves out the cost of maintaining the equipment and training two additional technicians.", "and training two additional technicians.", "기술자 두 명을 추가 교육하는 비용이", "그리고 기술자 두 명을 추가로 교육하는 비용을"],
  ["Once we factor those costs in, we only save money above five hundred units a month.", "we only save money", "비용이 절감되는 건", "우리가 비용을 절감하는 것은 오직"],
  ["Once we factor those costs in, we only save money above five hundred units a month.", "above five hundred units a month.", "월 500개를 넘을 때입니다", "월 500개를 초과할 때"],
  ["We're currently averaging four hundred units, and demand is unlikely to pick up before the end of this quarter.", "We're currently averaging four hundred units,", "현재 평균은 400개입니다", "현재 우리는 평균 400개입니다"],
  ["We're currently averaging four hundred units, and demand is unlikely to pick up before the end of this quarter.", "and demand is unlikely to pick up", "수요도 늘어날 가능성이 낮습니다", "그리고 수요는 늘어날 가능성이 낮습니다"],
  ["We're currently averaging four hundred units, and demand is unlikely to pick up before the end of this quarter.", "before the end of this quarter.", "이번 분기가 끝나기 전에는", "이번 분기가 끝나기 전에"],
  ["I'm asking for approval to extend the contract for three months and postpone the equipment purchase.", "to extend the contract for three months", "계약을 3개월 연장하고", "계약을 3개월 연장하는 데 대한"],
  ["I'm asking for approval to extend the contract for three months and postpone the equipment purchase.", "and postpone the equipment purchase.", "장비 구매를 미루는 것에 대해", "그리고 장비 구매를 미루는 데 대한"],
  ["Let me bring you up to date on preparations for the production launch.", "Let me bring you up to date", "최신 상황을 말씀드리겠습니다", "최신 상황을 알려 드리겠습니다"],
  ["Rather than wait for validation to finish, we've started preparing the documentation in parallel with the tests.", "Rather than wait for validation to finish,", "검증이 끝나기를 기다리는 대신", "검증이 끝나기를 기다리기보다는"],
  ["The only outstanding issue is whether the supplier can send us the final results by Friday.", "The only outstanding issue", "유일하게 남은 문제는", "유일하게 해결되지 않은 문제는"],
  ["The only outstanding issue is whether the supplier can send us the final results by Friday.", "is whether the supplier can send us", "공급사가 저희에게 보낼 수 있을지입니다", "공급사가 저희에게 보낼 수 있는지입니다"],
  ["If we haven't received them by then, I'll notify the customer on Monday morning and outline our contingency plan.", "If we haven't received them by then,", "그때까지 받지 못하면", "그때까지 그것들을 받지 못하면"]
].map(([en,phrase,old,ko])=>[JSON.stringify([en,phrase,old]),ko]))
function reviewedWorkParts(en,parts){
  if(!Array.isArray(parts))return parts
  return parts.map(([phrase,ko])=>[phrase,workLiteralFixes.get(JSON.stringify([en,phrase,ko]))??ko])
}

const practicalQuestions=new Map()
const revisedChunks=new Map()
function registerPractical(demo,raw){
  const qs=['회의를 언제로 옮기자는 건가요?','무엇을 언제 보내나요?','무엇을 예약했는지 확인하나요?','어디에 무엇을 맡겨야 하나요?','물품은 언제까지 도착할 예정인가요?','어떤 서류를 다시 확인해야 하나요?','막차 출발까지 몇 분 남았나요?','아직 무엇을 기다리나요?','어떤 설명을 부탁하나요?','시작 전에 무엇을 검토하나요?']
  const cuts=[[5,3],[6,2],[7],[5,4],[4,6],[7],[4,3],[7],[5,3],[5,3]]
  const meanings=['우리가 회의를 옮길 수 있을까요|금요일 오전으로','수정된 일정을 당신에게 보내 드릴게요|오늘 오후에','회의실을 이미 예약한 사람이 있나요?','본인의 방문증을 맡겨 주세요|안내 데스크에','배송 물품은 도착할 것으로 예상됩니다|이번 주가 끝날 때까지','청구서를 다시 한번 확인해 주시겠어요?','막차가 출발해요|20분 뒤에','우리는 아직 시험 결과를 기다리고 있어요.','저에게 차근차근 설명해 주시겠어요|새 절차를','변경 사항을 함께 검토해 봅시다|시작하기 전에']
  demo.cards.forEach((l,i)=>{
    practicalQuestions.set(l.en,[qs[i],l.ko])
    const words=tokens(l)
    const parts=cuts[i].map((n,j)=>[words.splice(0,n).join(' '),meanings[i].split('|')[j]])
    if(!validChunks(l.en,parts))throw Error('기본 구절 불일치 '+i)
    revisedChunks.set(l.en,parts)
  })
  const gloss=[
    "그 불일치 사항들이 없었더라면|우리가 우연히 알아챈|최종 시험 단계에서|우리는 그대로 출하를 진행했을 거예요|다시 생각해 보지도 않고",
    "무엇이 그를 그렇게 생각하게 했는지 모르겠어|그가 ~하고도 아무 탈 없이 넘어갈 수 있다고|막판에 발을 빼는 것|특히 우리가 이미 수고를 마다하지 않은 뒤에|그 사람 일정에 맞춰 주기 위해",
    "법무팀이 우리에게 회신해 주기만 하면|그들의 검토 의견을 담아 금요일까지|우리는 여전히 인쇄 마감일을 맞출 수 있어요|그들이 최종안을 승인하지 않더라도|다음 주까지는",
    "나는 너에게 부탁하는 게 아니야|나를 집까지 먼 길을 운전해 데려다 달라고|그냥 궁금했어|네가 나를 역에 내려 줄 수 있을지|어차피 네가 그쪽으로 가는 길이라면",
    "저라면 ~에 신중할 거예요|오버슈트 감소의 원인을 돌리는 것|게이트 저항 변경으로|우리도 프로브 위치를 바꿨기 때문에|두 시험 사이에",
    "내가 알게 되었을 때쯤에는|그들이 입주일을 미뤘다는 것을|약 2주만큼|이미 집주인에게 통보한 상태였어|내가 이사 나갈 거라고",
    "하버 스트리트역 너머로 가시는 승객은|센트럴역에서 내리셔야 합니다|하버 스트리트역까지 계속 타고 있기보다는|그리고 셔틀버스를 타셔야 합니다|동쪽 출구 바로 밖에서",
    "너에게 돈을 보내고 나서야|저녁 식사값으로|깨달았어|네가 이미 총액에서 내 몫을 빼 놓았다는 걸|내가 따로 지불했기 때문에",
    "또 다른 요청서를 제출할 필요는 없을 거예요|확인 메일을 한 번도 받지 못한 경우를 제외하면|환불금이 표시되지 않았더라도|고객님의 계좌에 아직",
    "정말 같이 가고 싶은 마음은 있지만|차라리 기다렸다가 확인할래|다음 주 내 근무 일정이 어떻게 되는지|지금 된다고 대답하기보다는|그리고 결국 너와의 약속을 취소해야 하는 상황에 이르는 것"
  ]
  raw.forEach((x,i)=>{
    practicalQuestions.set(x[0],[x[5],x[6],x[7]])
    const words=x[0].split(' ')
    const sizes=({2:[8,5,7,10,3],3:[4,7,4,9,6],7:[8,2,3,8,4]})[i]||x[4].map(([s])=>s.split(' ').length)
    const parts=sizes.map((n,j)=>[words.splice(0,n).join(' '),gloss[i].split('|')[j]])
    if(!validChunks(x[0],parts))throw Error('고급 구절 불일치 '+i)
    revisedChunks.set(x[0],parts)
  })
  for(const p of workLessons)for(const l of p.lines)practicalQuestions.set(l.en,[l.question,l.ko])
}
function practicalParts(line){
  const next=revisedChunks.get(line.en)
  if(!next||!state)return builtInChunks.get(line.en)
  const old=builtInChunks.get(line.en)
  let start=0
  const legacy=old.some(([en])=>{
    const lo=start;start+=en.split(' ').length
    const key='chunk:'+line.id+':'+lo+':'+(start-1)
    return !next.some(([s],i)=>s===en&&next.slice(0,i).reduce((a,[v])=>a+v.split(' ').length,0)===lo)&&
      (state.stats[key]||state.stars.includes(key)||checkedPart(line,lo,start-1)||state.notes?.some(n=>n.lid===line.id&&n.start===lo&&n.end===start-1))
  })
  return legacy?old:next
}
function workMenu(){
  sheet('업무 영어 추가','<p>원문과 해석만 추가합니다. 음원은 관리에서 비용 확인 후 생성하세요.</p><div id="workOptions"></div><button id="workAdd" class="blue wideStudy">선택한 문제 추가</button>')
  const seen=new Set(allLines().map(l=>norm(l.en)))
  $('workOptions').innerHTML=workLessons.map((p,i)=>{
    const exists=p.lines.some(l=>seen.has(norm(l.en)))
    return '<label><input type="checkbox" value="'+i+'" '+(exists?'disabled':'checked')+'> '+p.kind+' · '+esc(p.title)+(exists?' (중복)':'')+'</label>'
  }).join('')
  click('workAdd',async()=>{
    if(busy)return toast('음원 생성 후 추가하세요.')
    const chosen=[...$('workOptions').querySelectorAll('input:checked')].map(b=>workLessons[+b.value])
    if(!chosen.length)return toast('추가할 문제를 선택하세요.')
    const added=chosen.map(p=>({id:uid(),title:p.title,kind:p.kind,domain:p.domain,topic:p.topic,lines:p.lines.map(({question,...line})=>({...structuredClone(line),id:uid()}))}))
    for(const p of added)for(const l of p.lines)validLine(l)
    $('workAdd').disabled=true
    state.packs.push(...added)
    try{await save()}catch{state.packs=state.packs.filter(p=>!added.includes(p));return closeSheet()}
    closeSheet();updateManage();toast(added.length+'문제 추가 · 관리에서 음원을 생성하세요.')
  })
}
click('workMenu',workMenu)

function practicalList(){
  const complete=library().filter(p=>p.lines.every(l=>l.ready))
  sheet('실전 청취','<p>한 번에 듣고 핵심 내용을 확인하세요. 자유 연습은 복습 일정에 반영되지 않아요.</p><div id="listenOptions"></div>')
  for(const p of complete){
    const work=workLessons.find(v=>v.lines.length===p.lines.length&&v.lines.every((l,i)=>l.en===p.lines[i].en))
    const button=document.createElement('button')
    button.className='savedEntry'
    button.textContent=p.title+' · '+p.lines.length+'문장'
    button.onclick=()=>{
      closeSheet();examPanel('run')
      studySession=null
      $('question').innerHTML='<div id="paper"></div>'
      comprehension(p.lines[0],[],p,work)
    }
    $('listenOptions').append(button)
  }
}
function comprehension(line,targets,pack,work){
  const host=$('paper')
  const [question,answer,hint]=work?[work.question,work.answer]:pack&&pack.lines.length>1?
    ['들은 내용을 순서대로 요약해 보세요.',pack.lines.map(l=>l.ko).join(' ')]:
    practicalQuestions.get(line.en)||['누가 어떤 상황에서 무엇을 말했나요?',line.ko]
  const transcript=pack?pack.lines.map(l=>(l.speaker?l.speaker+' · ':'')+l.en).join('\n'):line.en
  host.innerHTML='<small>실전 청취 · 1×</small><button id="realPlay" class="blue wideStudy">▶ 전체 듣기</button><p id="realPrompt">먼저 끝까지 들어보세요.</p><div id="realTask" hidden><textarea id="realResponse" rows="3" placeholder="들은 내용을 적거나 말로 요약해 보세요."></textarea><button id="realShow" class="wideStudy">정답과 원문 보기</button><div id="realResult"></div></div>'
  const play=$('realPlay')
  play.onclick=async()=>{
    if(playingButton===play&&sampleId){stopSample();return}
    stopSample()
    const v=serial
    play.disabled=true
    try{
      const {pcm}=pack?await materialize(pack):await clipFor(line,!targets[0]?.variant)
      if(v!==serial||!host.isConnected)return
      playingButton=play;sampleId='practical';play.dataset.idleLabel='▶ 다시 듣기'
      sample.src=URL.createObjectURL(wav(pcm));sample.playbackRate=1
      play.textContent='Ⅱ 정지'
      sample.addEventListener('ended',()=>{
        if(!host.isConnected||serial!==v+1)return
        $('realPrompt').textContent=question
        $('realTask').hidden=false
      },{once:true})
      await sample.play()
    }catch{if(v===serial){stopSample();toast('음원 재생을 다시 시도하세요.')}}
    finally{play.disabled=false}
  }
  click('realShow',()=>{
    $('realShow').hidden=true
    $('realResponse').readOnly=true
    const result=$('realResult')
    result.innerHTML='<p class="realAnswer">'+esc(answer)+'</p><p style="white-space:pre-line">'+esc(transcript)+'</p>'+(hint?'<p class="info">'+esc(hint)+'</p>':'')
    if(!targets.length){
      result.insertAdjacentHTML('beforeend','<button id="realDone" class="blue wideStudy">다른 문제 듣기</button>')
      click('realDone',()=>{studyHome();practicalList()})
      return
    }
    result.insertAdjacentHTML('beforeend','<p>놓친 구절만 체크하세요. 나머지는 정답으로 기록합니다.</p>'+targets.map(m=>'<label class="missed"><input type="checkbox"> '+esc(excerpt(m))+'</label>').join('')+'<button class="blue wideStudy" id="realGrade">모두 이해했어요</button>')
    const boxes=[...result.querySelectorAll('input')]
    result.onchange=()=>{$('realGrade').textContent=boxes.some(b=>b.checked)?'체크한 구절만 오답 처리':'모두 이해했어요'}
    const attempts=targets.map(chunkAttempt)
    click('realGrade',async()=>{
      const btn=$('realGrade')
      btn.disabled=true
      try{
        for(const [i,m] of targets.entries()){await prepareChunk(m);await attempts[i](!boxes[i].checked)}
        if(!host.isConnected||page!==2)return
        result.onchange=null
        boxes.forEach(b=>b.disabled=true)
        const missed=boxes.filter(b=>b.checked).length
        btn.textContent=(missed?'오답 '+missed+'개 · 15분 후 복습':'정답 기록 완료')+' · 다음'
        btn.onclick=()=>{studySession.index++;showStudy()}
        for(const [i,m] of targets.entries()){
          const b=document.createElement('button');b.textContent='단어 선택 · '+excerpt(m)
          b.onclick=()=>editNote(m,null,true)
          const flag=document.createElement('div')
          const words=document.createElement('p');result.append(b,words,flag);markControls(m,flag,words)
        }
      }catch{toast('저장 실패 · 다시 시도하세요.')}
      finally{btn.disabled=false}
    })
  })
}
