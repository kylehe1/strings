import { A, Head } from '../components/ui'
export const Missing = ({ what = 'page', to = '/' }: { what?: string; to?: string }) => <><Head title={`That ${what} is not here`}>The link may be old, or mistyped.</Head><A className="btn main" href={to}>Go back</A></>
export default Missing
