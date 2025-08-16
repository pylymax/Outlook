import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"

export default function VixEducation() {
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>VIX Education & FAQs</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="prose max-w-none">
          <h3>VIX Basics</h3>
          <ul>
            <li>What is the VIX? The VIX reflects the market's expectation of 30-day forward volatility of the S&amp;P 500 based on option prices.</li>
            <li>Why does it spike? Large demand for downside protection drives option premiums higher, pushing the VIX up.</li>
            <li>How is it used? As a sentiment and risk gauge; higher VIX generally implies higher expected near-term swings.</li>
          </ul>
        </div>
        <Accordion type="single" collapsible className="w-full mt-4">
          <AccordionItem value="item-1">
            <AccordionTrigger>What is the VIX?</AccordionTrigger>
            <AccordionContent>
              The VIX (Cboe Volatility Index) is a real-time market index that represents the market's expectation of
              30-day forward-looking volatility. Derived from the prices of S&amp;P 500 index options, it is often
              referred to as the "fear gauge" because it tends to rise when investors anticipate increased market
              turmoil.
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="item-2">
            <AccordionTrigger>How is the VIX calculated?</AccordionTrigger>
            <AccordionContent>
              The VIX is calculated by the Cboe (Chicago Board Options Exchange) using a complex formula that
              aggregates the weighted prices of a wide range of S&amp;P 500 index options. It measures the implied
              volatility of these options, which reflects the market's expectation of future price fluctuations.
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="item-3">
            <AccordionTrigger>Why does the VIX spike?</AccordionTrigger>
            <AccordionContent>
              The VIX typically spikes during periods of market uncertainty, economic crises, geopolitical events,
              or any news that could lead to significant price swings in the S&amp;P 500. Investors often buy put
              options (which benefit from falling prices) as a hedge during such times, driving up option prices and
              thus the implied volatility measured by the VIX.
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="item-4">
            <AccordionTrigger>What is Contango/Backwardation?</AccordionTrigger>
            <AccordionContent>
              These terms describe the shape of the VIX futures curve.
              <ul className="list-disc pl-5 mt-2">
                <li>
                  <strong>Contango:</strong> When longer-dated VIX futures trade at a higher price than shorter-dated
                  futures or the spot VIX. This is the typical state, indicating expectations of higher volatility
                  in the future.
                </li>
                <li>
                  <strong>Backwardation:</strong> When longer-dated VIX futures trade at a lower price than
                  shorter-dated futures or the spot VIX. This is less common and often occurs during periods of
                  high current volatility, indicating that the market expects volatility to decrease in the future.
                </li>
              </ul>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </CardContent>
    </Card>
  )
}
