import {getStories,getReviews} from '@/lib/stories-reviews';
import { Home } from '@/components/home';
import { getPromotions } from '@/lib/promotions';
import { getSpecialists } from '@/lib/specialists';
import { getDirections } from '@/lib/directions';
export const dynamic='force-dynamic';
export default async function Page(){const [offers,specialists,directions,stories,reviews]=await Promise.all([getPromotions().catch(()=>({data:[],featuredIds:[]})),getSpecialists().catch(()=>[]),getDirections().catch(()=>[]),getStories().catch(()=>[]),getReviews().catch(()=>[])]);return <Home offers={offers} specialists={specialists} directions={directions} stories={stories} reviews={reviews}/>}
