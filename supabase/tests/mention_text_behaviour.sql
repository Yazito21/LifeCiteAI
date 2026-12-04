-- public.mention_text must agree with visibility-tracking/mention-text.ts.
-- Generated from mention_text_cases.json.
do $mention$
begin
  if public.mention_text('We like Targus.') is distinct from 'We like Targus.' then
    raise exception 'mention_text case failed: plain name kept';
  end if;
  if public.mention_text('See https://www.targus.com/us?x=1 for more') is distinct from 'See                               for more' then
    raise exception 'mention_text case failed: bare address';
  end if;
  if public.mention_text('**[Ace Mach](https://www.google.com/maps/search/Ace+Mach)** is local') is distinct from '**[Ace Mach                                              ** is local' then
    raise exception 'mention_text case failed: link keeps label';
  end if;
  if public.mention_text('Good value. ([belkin.com](https://www.belkin.com/p/a?utm_source=openai))') is distinct from 'Good value.                                                             ' then
    raise exception 'mention_text case failed: bracketed domain citation';
  end if;
  if public.mention_text('Book on [Booking.com](https://www.booking.com/).') is distinct from 'Book on [Booking.com                           .' then
    raise exception 'mention_text case failed: domain label outside brackets stays';
  end if;
  if public.mention_text('[Wiki](https://en.wikipedia.org/wiki/Moshi_(brand)) says') is distinct from '[Wiki                                               says' then
    raise exception 'mention_text case failed: brackets inside the address';
  end if;
  if public.mention_text('Order at lovnscoffee.com today') is distinct from 'Order at lovnscoffee.com today' then
    raise exception 'mention_text case failed: written domain stays';
  end if;
  if public.mention_text('官网https://kfm-hk.com。金德科技') is distinct from '官网                  。金德科技' then
    raise exception 'mention_text case failed: Chinese punctuation ends an address';
  end if;
  if public.mention_text('😀 金德 https://a.com/x 后') is distinct from '😀 金德                 后' then
    raise exception 'mention_text case failed: emoji before a link';
  end if;
end
$mention$;
